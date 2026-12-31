import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const WATCH_DIRS = ['src', 'public'];
const WATCH_FILES = ['index.html', 'vite.config.ts', 'tailwind.config.js'];
const DEBOUNCE_MS = 4000;
const PROJECT_ID = 'studio-9328246611-63278';

let debounceTimer = null;
let isDeploying = false;
let hasQueuedChange = false;

function timestamp() {
  return new Date().toLocaleTimeString();
}

function runCommand(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      stdio: 'inherit',
      shell: true,
    });
    child.on('close', (code) => resolve(code === 0));
    child.on('error', () => resolve(false));
  });
}

async function buildAndDeploy() {
  isDeploying = true;
  hasQueuedChange = false;

  console.log(`\n[${timestamp()}] Change detected — building production bundle...`);
  const built = await runCommand('npm', ['run', 'build']);
  if (!built) {
    console.error(`[${timestamp()}] Build failed; skipping deploy until next save.`);
    isDeploying = false;
    if (hasQueuedChange) scheduleDeploy();
    return;
  }

  console.log(`[${timestamp()}] Build passed — deploying to Firebase Hosting (${PROJECT_ID})...`);
  const firebaseBin = process.platform === 'win32' ? 'firebase.cmd' : 'firebase';
  const deployed = await runCommand(firebaseBin, [
    'deploy',
    '--only',
    'hosting',
    '--project',
    PROJECT_ID,
    '--non-interactive',
  ]);

  if (deployed) {
    console.log(`[${timestamp()}] Live on https://${PROJECT_ID}.web.app`);
  } else {
    console.error(`[${timestamp()}] Firebase deploy failed.`);
  }

  isDeploying = false;
  if (hasQueuedChange) {
    scheduleDeploy();
  }
}

function scheduleDeploy(changedPath) {
  if (changedPath) {
    console.log(`[${timestamp()}] Queued: ${changedPath}`);
  }
  if (isDeploying) {
    hasQueuedChange = true;
    return;
  }
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void buildAndDeploy();
  }, DEBOUNCE_MS);
}

for (const dir of WATCH_DIRS) {
  const fullDir = path.join(ROOT, dir);
  if (!fs.existsSync(fullDir)) continue;
  fs.watch(fullDir, { recursive: true }, (_eventType, filename) => {
    if (!filename) return;
    scheduleDeploy(path.join(dir, filename));
  });
}

for (const file of WATCH_FILES) {
  const fullFile = path.join(ROOT, file);
  if (!fs.existsSync(fullFile)) continue;
  fs.watch(fullFile, () => {
    scheduleDeploy(file);
  });
}

console.log(`[${timestamp()}] Watching src/, public/, and root config files...`);
console.log(`Any save will auto-build and deploy to https://${PROJECT_ID}.web.app after ${DEBOUNCE_MS / 1000}s.`);
