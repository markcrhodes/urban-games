import type {
  ModeCapabilityMeta,
  NarrativeMode,
  Suspect,
  SuspectMetadata,
  TrailDefinition,
} from '../types/mystery';

export type ExtendedMode =
  | 'The Relic Hunt'
  | 'The Chrono-Anomaly'
  | 'The Reverse Heist'
  | 'AR Cryptozoology'
  | 'Risk'
  | 'Asset Extraction';

export const MODE_CAPABILITIES: Record<NarrativeMode, ModeCapabilityMeta> = {
  'Murder Mystery': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'Paranormal & Ghost Hunt': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'Espionage & Cold War Thriller': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'Treasure Hunt & Cryptic Heist': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'Sci-Fi Survival & Outbreak': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'Culinary & Pub Crawl Quest': { category: 'mystery', teamLabel: '1 Team', status: 'playable' },
  'The Relic Hunt': { category: 'adventure', teamLabel: '1 Team', status: 'playable' },
  'The Chrono-Anomaly': { category: 'adventure', teamLabel: '1 Team', status: 'playable' },
  'The Reverse Heist': { category: 'adventure', teamLabel: '1 Team', status: 'playable' },
  'AR Cryptozoology': { category: 'adventure', teamLabel: '1 Team', status: 'playable' },
  Risk: {
    category: 'multi-team',
    teamLabel: '2 Teams',
    status: 'cloud-placeholder',
    placeholderNote:
      'Interactive local preview ready — live cross-team territory sync & push alerts require a Firebase/Firestore backend.',
  },
  'Asset Extraction': {
    category: 'multi-team',
    teamLabel: '2+ Teams',
    status: 'cloud-placeholder',
    placeholderNote:
      'Interactive local preview ready — live carrier beacon tracking & steal cooldowns require a Firebase/Firestore backend.',
  },
};

export interface CryptidEntry {
  id: string;
  name: string;
  species: string;
  rarity: 'Uncommon' | 'Rare' | 'Mythic';
  habitatZone: string;
  lore: string;
  soundCue: string;
  accentHex: string;
}

export const MANCHESTER_CRYPTIDS: CryptidEntry[] = [
  {
    id: 'cry-1',
    name: 'Irwell Clockwork Eel',
    species: 'Mechanica Anguilla',
    rarity: 'Rare',
    habitatZone: 'Castlefield Canals',
    lore: 'Forged in 1842 mill runoff, its brass dorsal fins tick softly beneath lock gates at dusk.',
    soundCue: 'Low brass ticking (144 BPM)',
    accentHex: '#2DD4BF',
  },
  {
    id: 'cry-2',
    name: 'Spectral Worker Bee',
    species: 'Apis Mancunia Lumina',
    rarity: 'Mythic',
    habitatZone: "St Peter's Square",
    lore: 'A glowing golden sentinel that hovers around civic stonework, leaving trails of pollen-like stardust.',
    soundCue: 'Harmonic golden hum',
    accentHex: '#FBBF24',
  },
  {
    id: 'cry-3',
    name: 'Ancoats Steam Moth',
    species: 'Lepidoptera Vaporis',
    rarity: 'Uncommon',
    habitatZone: 'Ancoats & New Islington',
    lore: 'Drawn to brick chimneys and warm bakery vents; its wings shimmer like wet slate.',
    soundCue: 'Soft hiss of released steam',
    accentHex: '#38BDF8',
  },
  {
    id: 'cry-4',
    name: 'Castlefield Stone Wyrm',
    species: 'Draco Viaductus',
    rarity: 'Mythic',
    habitatZone: 'Roman Fort & Viaducts',
    lore: 'Camouflages seamlessly against red sandstone arches until aligned with a 15-meter bio-scanner.',
    soundCue: 'Deep sandstone rumble',
    accentHex: '#F97316',
  },
  {
    id: 'cry-5',
    name: 'Shambles Shadow Fox',
    species: 'Vulpes Umbra',
    rarity: 'Rare',
    habitatZone: 'Medieval Quarter',
    lore: 'Only visible in peripheral vision near timber-framed gables; vanishes when stared at directly.',
    soundCue: 'Crisp pawsteps on cobbles',
    accentHex: '#A78BFA',
  },
  {
    id: 'cry-6',
    name: 'Deansgate Glass Owl',
    species: 'Strigiformes Vitrea',
    rarity: 'Rare',
    habitatZone: 'Deansgate & Spinningfields',
    lore: 'Reflects city neon across translucent feathers, roosting on Victorian ironwork.',
    soundCue: 'Crystalline chime hoot',
    accentHex: '#34D399',
  },
];

export interface ChronoArchiveEntry {
  pastYear: string;
  pastTitle: string;
  pastDescription: string;
  presentObservation: string;
  anomalyRiddle: string;
}

export const CHRONO_ARCHIVES: ChronoArchiveEntry[] = [
  {
    pastYear: '1894',
    pastTitle: 'The Iron Exchange Clock',
    pastDescription:
      'In 1894, horse-drawn trams rattled past the grand sandstone colonnade beneath four gas-lit lanterns and the carved foundation year.',
    presentObservation:
      'Today the trams are electric Metrolink lines, yet the stone pediment still carries the Victorian cipher.',
    anomalyRiddle: 'Slide back to 1894 to spot the hidden 4-digit temporal anchor.',
  },
  {
    pastYear: '1912',
    pastTitle: 'Canal Basin Tollhouse',
    pastDescription:
      'Archival plate #1912 shows cotton barges queuing three-deep beneath the iron gantry crane.',
    presentObservation:
      'Now a quiet cobbled walkway — compare the iron arch rivets against the 1912 blueprint.',
    anomalyRiddle: 'Align Past & Present to reveal the 4-digit lock-gate stamp.',
  },
  {
    pastYear: '1938',
    pastTitle: 'The Civic Reading Rotunda',
    pastDescription:
      'Pre-war blueprints show the grand dome ringed by brass compass inscriptions facing true north.',
    presentObservation:
      'Look up at the portico today — the temporal rift echoes from the central inscription.',
    anomalyRiddle: 'Drag the time curtain past 50% to expose the 1938 archive code.',
  },
  {
    pastYear: '1967',
    pastTitle: 'Northern Quarter Press Alley',
    pastDescription:
      'Black-and-white press negatives capture neon signs and midnight delivery vans outside the old printworks.',
    presentObservation:
      'Street murals now cover the brickwork, but the old iron lintel still holds the temporal signature.',
    anomalyRiddle: 'Sync the 1967 negative with the present wall to extract the final code.',
  },
];

function makeSuspectSet(
  prefix: string,
  coverFallback: string,
  entries: { alias: string; title: string; backstory: string; trait: string }[]
): { suspects: Suspect[]; suspectMeta: Record<string, SuspectMetadata> } {
  const suspects: Suspect[] = entries.map((e, i) => ({
    id: `${prefix}${i + 1}`,
    alias: e.alias,
    title: e.title,
    backstory: e.backstory,
    isGuilty: i === 0,
    status: 'Active',
  }));
  const suspectMeta: Record<string, SuspectMetadata> = {};
  entries.forEach((e, i) => {
    const id = `${prefix}${i + 1}`;
    suspectMeta[id] = {
      suspectId: id,
      realName: e.alias,
      clearanceLevel: i === 0 ? 'PRIMARY TARGET' : `SECTOR ${i + 1}`,
      knownTraits: [e.trait, 'Manchester Field Record'],
      alibiSummary: e.backstory,
      avatarCode: `${prefix.toUpperCase()}${i + 1}`,
      portraitImage: coverFallback,
    };
  });
  return { suspects, suspectMeta };
}

const relicSet = makeSuspectSet('sus-rh', '/covers/treasure-heist.jpg', [
  { alias: 'Crown of the Irwell', title: 'Complete Artifact Core', backstory: 'The central brass astrolabe forged from all recovered Manchester fragments.', trait: 'Relic Core' },
  { alias: 'Fragment I · Brass Gear', title: 'Northern Quadrant Shard', backstory: 'Recovered from the Victorian clockwork archive.', trait: 'North Rune' },
  { alias: 'Fragment II · Sandstone Seal', title: 'Roman Basin Shard', backstory: 'Carved with a 1st-century garrison emblem.', trait: 'South Rune' },
  { alias: 'Fragment III · Silver Lens', title: 'Observatory Shard', backstory: 'Focuses sunlight through the central prism.', trait: 'East Rune' },
  { alias: 'Fragment IV · Iron Keyring', title: 'Guild Vault Shard', backstory: 'Locks the outer ring into final alignment.', trait: 'West Rune' },
  { alias: 'Fragment V · Copper Coil', title: 'Telegraph Shard', backstory: 'Resonates when aligned with magnetic north.', trait: 'Signal Rune' },
  { alias: 'Fragment VI · Velvet Ribbon', title: 'Royal Exchange Shard', backstory: 'Binds the merchant seal to the relic frame.', trait: 'Trade Rune' },
  { alias: 'Fragment VII · Slate Tablet', title: 'Cathedral Shard', backstory: 'Inscribed with medieval stonecutters’ marks.', trait: 'Stone Rune' },
  { alias: 'Fragment VIII · Amber Prism', title: 'Canal Lock Shard', backstory: 'Refracts golden light across the assembly board.', trait: 'Light Rune' },
  { alias: 'Fragment IX · Tin Compass', title: 'Ancoats Mill Shard', backstory: 'Points toward the final assembly pedestal.', trait: 'Mill Rune' },
]);

const chronoSet = makeSuspectSet('sus-ca', '/covers/paranormal-ghost.jpg', [
  { alias: 'The 1894 Clockmaker', title: 'Origin of the Temporal Rift', backstory: 'Wound the master civic pendulum backward during the great eclipse.', trait: '1894 Anomaly' },
  { alias: 'Station Master Holt', title: '1912 Railway Witness', backstory: 'Logged a ghost locomotive arriving 40 years early.', trait: '1912 Ledger' },
  { alias: 'Archivist Clara Penn', title: '1938 Library Keeper', backstory: 'Preserved the pre-war architectural plates.', trait: '1938 Blueprint' },
  { alias: 'Pressman Eddie Shaw', title: '1967 Photojournalist', backstory: 'Captured double-exposed street scenes in the Northern Quarter.', trait: '1967 Negative' },
  { alias: 'Barge Captain Finch', title: '1888 Canal Pilot', backstory: 'Reported reversed currents at Castlefield Basin.', trait: '1888 Logbook' },
  { alias: 'Dr. Miriam Sterling', title: '2026 Temporal Physicist', backstory: 'First detected the Manchester chronon spike.', trait: '2026 Telemetry' },
  { alias: 'Bellringer Thomas', title: '1877 Town Hall Guard', backstory: 'Heard the clock strike thirteen at noon.', trait: '1877 Chime' },
  { alias: 'Telegrapher Maeve', title: '1924 Signal Operator', backstory: 'Received Morse messages dated a century ahead.', trait: '1924 Tape' },
  { alias: 'Mason Arthur Greaves', title: '1901 Stonecutter', backstory: 'Carved hidden dates behind the portico.', trait: '1901 Chisel' },
  { alias: 'Tram Conductor Joe', title: '1948 Night Shift', backstory: 'Drove through a fog bank that lasted 100 years.', trait: '1948 Ticket' },
]);

const heistSet = makeSuspectSet('sus-rv', '/covers/espionage-thriller.jpg', [
  { alias: 'Vault Pedestal Omega', title: 'Final Plant Objective', backstory: 'The central museum plinth where the decoy artifact must be swapped undetected.', trait: 'Final Swap' },
  { alias: 'Grid Node Alpha', title: 'Laser Corridor A', backstory: 'Infrared sweep protecting the north approach.', trait: 'Laser Grid' },
  { alias: 'Grid Node Beta', title: 'Acoustic Floor Sensor', backstory: 'Detects rushed footsteps near the square.', trait: 'Motion Sweep' },
  { alias: 'Grid Node Gamma', title: 'Thermal Camera Array', backstory: 'Sweeps the archway every 15 seconds.', trait: 'Thermal Net' },
  { alias: 'Grid Node Delta', title: 'Magnetic Door Seal', backstory: 'Locked by a rotating 4-digit override.', trait: 'Mag-Lock' },
  { alias: 'Grid Node Epsilon', title: 'Roofline Beacon', backstory: 'Links the perimeter alarms to security HQ.', trait: 'Relay Link' },
  { alias: 'Grid Node Zeta', title: 'Pressure Plinth', backstory: 'Requires balanced weight swap calibration.', trait: 'Weight Sensor' },
  { alias: 'Grid Node Eta', title: 'Fiber Optic Trunk', backstory: 'Carries encrypted patrol schedules.', trait: 'Data Tap' },
  { alias: 'Grid Node Theta', title: 'Vault Airlock', backstory: 'Sealed behind dual-frequency jammers.', trait: 'Airlock' },
  { alias: 'Grid Node Iota', title: 'Exit Extraction Gate', backstory: 'Opens silently once all sensors are bypassed.', trait: 'Exfil Route' },
]);

const cryptoSet = makeSuspectSet('sus-cr', '/covers/scifi-outbreak.jpg', [
  { alias: 'Spectral Worker Bee', title: 'Mythic Apex Cryptid', backstory: 'The rarest glowing guardian of Manchester’s civic skyline.', trait: 'Mythic · Civic' },
  { alias: 'Irwell Clockwork Eel', title: 'Canal Habitat Cryptid', backstory: 'Glides silently beneath historic lock gates.', trait: 'Rare · Canal' },
  { alias: 'Ancoats Steam Moth', title: 'Mill District Cryptid', backstory: 'Flutters through warm brick mill alleys.', trait: 'Uncommon · Mills' },
  { alias: 'Castlefield Stone Wyrm', title: 'Viaduct Cryptid', backstory: 'Rests camouflaged on Roman sandstone.', trait: 'Mythic · Ruins' },
  { alias: 'Shambles Shadow Fox', title: 'Medieval Quarter Cryptid', backstory: 'Darts between timbered rooftops at twilight.', trait: 'Rare · Cobbles' },
  { alias: 'Deansgate Glass Owl', title: 'Skyline Cryptid', backstory: 'Perches invisibly on iron streetlamps.', trait: 'Rare · Ironwork' },
  { alias: 'Piccadilly Neon Newt', title: 'Fountain Cryptid', backstory: 'Bioluminescent amphibian spotted after rain.', trait: 'Uncommon · Plaza' },
  { alias: 'Salford Fog Hound', title: 'Riverbank Cryptid', backstory: 'Leaves misty pawprints along the towpath.', trait: 'Rare · Towpath' },
  { alias: 'Exchange Brass Beetle', title: 'Arcade Cryptid', backstory: 'Ticks in rhythm with old pocket watches.', trait: 'Uncommon · Arcade' },
  { alias: 'Cathedral Bell Sprite', title: 'Belfry Cryptid', backstory: 'Echoes musical chimes when scanned.', trait: 'Rare · Belfry' },
]);

const riskSet = makeSuspectSet('sus-rk', '/covers/murder-mystery.jpg', [
  { alias: 'Region 01 · Civic Core', title: "St Peter's & Town Hall", backstory: 'High-value central territory — lock 5 regions to win.', trait: 'Central Sector' },
  { alias: 'Region 02 · Northern Quarter', title: 'Stevenson Square', backstory: 'Fast street-grid sector with 5 sequential sub-clues.', trait: 'East Sector' },
  { alias: 'Region 03 · Castlefield', title: 'Roman Basin & Canals', backstory: 'Bridgehead territory controlling the southern approach.', trait: 'South Sector' },
  { alias: 'Region 04 · Medieval Quarter', title: 'Cathedral & Shambles', backstory: 'Historic stronghold with tight alleyways.', trait: 'North Sector' },
  { alias: 'Region 05 · Ancoats', title: 'Cutting Room Square', backstory: 'Industrial mill territory on the eastern flank.', trait: 'Mill Sector' },
  { alias: 'Region 06 · Deansgate', title: 'King Street Corridor', backstory: 'High-traffic spine connecting north and south.', trait: 'West Sector' },
  { alias: 'Region 07 · Spinningfields', title: 'Hardman Square', backstory: 'Modern plaza with open sightlines.', trait: 'Plaza Sector' },
  { alias: 'Region 08 · Piccadilly', title: 'Gardens & Canal Basin', backstory: 'Transit hub frequently contested by both teams.', trait: 'Hub Sector' },
  { alias: 'Region 09 · Oxford Road', title: 'Corridor & Arches', backstory: 'University strip with rapid sub-clue chains.', trait: 'Campus Sector' },
  { alias: 'Region 10 · New Islington', title: 'Marina & Cotton Field', backstory: 'Waterfront perimeter sector.', trait: 'Marina Sector' },
]);

const extractSet = makeSuspectSet('sus-ae', '/covers/culinary-pub.jpg', [
  { alias: 'The Meridian Briefcase', title: 'Primary Virtual Asset', backstory: 'Encrypted hot-potato package pulsing every 30 seconds on team radar.', trait: 'Live Asset' },
  { alias: 'Drop Zone Alpha', title: 'Civic Extraction Point', backstory: 'Initial drop coordinates in central Manchester.', trait: 'Drop Zone' },
  { alias: 'Drop Zone Beta', title: 'Canal Footbridge', backstory: 'High-risk choke point for counter-cipher steals.', trait: 'Steal Zone' },
  { alias: 'Drop Zone Gamma', title: 'Northern Quarter Alley', backstory: 'Tight corners ideal for evading rival squads.', trait: 'Evasion Zone' },
  { alias: 'Drop Zone Delta', title: 'Cathedral Gardens', backstory: 'Open green with wide 30m safe-steal radius.', trait: 'Open Zone' },
  { alias: 'Drop Zone Epsilon', title: 'Ancoats Square', backstory: 'Secondary extraction beacon.', trait: 'Exfil Point' },
  { alias: 'Drop Zone Zeta', title: 'Deansgate Arches', backstory: 'Signal-shielded railway underpass.', trait: 'Blind Spot' },
  { alias: 'Drop Zone Eta', title: 'Spinningfields Lawn', backstory: 'Broad plaza for final countdown hold.', trait: 'Hold Zone' },
  { alias: 'Drop Zone Theta', title: 'Piccadilly Basin', backstory: 'Waterfront relay transfer point.', trait: 'Relay Point' },
  { alias: 'Drop Zone Iota', title: 'Castlefield Bowl', backstory: 'Final extraction amphitheatre.', trait: 'Final Exfil' },
]);

function buildExtendedTrail(params: {
  mode: ExtendedMode;
  caseCode: string;
  title: string;
  subtitle: string;
  districtName: string;
  coverImage: string;
  accentHex: string;
  briefing: string;
  resolutionSummary: string;
  codes: [string, string, string, string];
  set: { suspects: Suspect[]; suspectMeta: Record<string, SuspectMetadata> };
}): TrailDefinition {
  const {
    mode,
    caseCode,
    title,
    subtitle,
    districtName,
    coverImage,
    accentHex,
    briefing,
    resolutionSummary,
    codes,
    set,
  } = params;

  const baseCoords = [
    { lat: 53.4789, lng: -2.2446 },
    { lat: 53.4819, lng: -2.2385 },
    { lat: 53.4762, lng: -2.2528 },
    { lat: 53.4848, lng: -2.2435 },
  ];

  const wpIds = [1, 2, 3, 4].map((n) => `wp-ext-${caseCode.toLowerCase()}-${n}`);
  const clueIds = [1, 2, 3, 4].map((n) => `clue-ext-${caseCode.toLowerCase()}-${n}`);
  const innocentIds = set.suspects.filter((s) => !s.isGuilty).map((s) => s.id);
  const batches = [
    innocentIds.slice(0, 3),
    innocentIds.slice(3, 6),
    innocentIds.slice(6, 9),
    [],
  ];

  const evidenceTypes: ('Physical' | 'Document' | 'Audio' | 'Cipher')[] = [
    'Physical',
    'Document',
    'Audio',
    'Cipher',
  ];

  const waypoints = wpIds.map((id, i) => ({
    id,
    name: `${districtName} Waypoint ${i + 1}`,
    coordinates: baseCoords[i],
    geofenceRadiusMeters: 15,
    targetDescription: `Inspect the landmark plaque and enter the 4-digit verification code.`,
    clueId: clueIds[i],
    deadDropCode: codes[i],
  }));

  const clues = clueIds.map((id, i) => ({
    id,
    waypointId: wpIds[i],
    title: `${title} · Stage ${i + 1}`,
    evidenceType: evidenceTypes[i],
    narrativeExcerpt: `Stage ${i + 1} verified at ${districtName}. Progress recorded for ${mode}.`,
    targetEliminationRule: {
      attributeToClear:
        i < 3 ? `Stage ${i + 1} Objective Verified` : `Final Objective Confirmed`,
      suspectIdsToEliminate: batches[i],
    },
  }));

  const fieldIntel: TrailDefinition['fieldIntel'] = {};
  wpIds.forEach((wpId, i) => {
    fieldIntel[wpId] = {
      waypointId: wpId,
      sectorCode: `${caseCode}-0${i + 1}`,
      plaqueTranscription: `${title.toUpperCase()} — STAGE ${i + 1} FIELD MARKER [CODE: ${codes[i]}]`,
      observationPrompt: `Verify the landmark detail and enter the 4-digit code.`,
      signalHint: `4-digit verification code: ${codes[i].split('').join('-')}`,
      compassBearingTarget: (i * 90 + 35) % 360,
      audioMorseText: i === 2 ? `${caseCode} NODE 3 CODE ${codes[i]}` : undefined,
    };
  });

  return {
    mode,
    caseCode,
    title,
    subtitle,
    districtName,
    coverImage,
    accentHex,
    briefing,
    resolutionSummary,
    defaultOrigin: baseCoords[0],
    waypoints,
    fieldIntel,
    clues,
    suspects: set.suspects,
    suspectMeta: set.suspectMeta,
  };
}

export const EXTENDED_TRAILS: Record<ExtendedMode, TrailDefinition> = {
  'The Relic Hunt': buildExtendedTrail({
    mode: 'The Relic Hunt',
    caseCode: 'RELIC-07',
    title: 'The Crown of the Irwell',
    subtitle: 'Collaborative Artifact Fragment & Finale Assembly Adventure',
    districtName: 'Castlefield & Civic Quarter',
    coverImage: '/covers/treasure-heist.jpg',
    accentHex: '#F59E0B',
    briefing:
      'Centuries ago, Manchester’s guild astrolabe was shattered and hidden across the city. Solve landmark puzzles to recover every virtual relic fragment, then rotate and lock them together in the Relic Assembly Vault.',
    resolutionSummary:
      'Every brass fragment locked into place! The Crown of the Irwell hums back to life as your team completes the ancient Manchester artifact.',
    codes: ['1842', '1908', '1761', '2026'],
    set: relicSet,
  }),
  'The Chrono-Anomaly': buildExtendedTrail({
    mode: 'The Chrono-Anomaly',
    caseCode: 'CHRONO-94',
    title: 'Echoes of 1894',
    subtitle: 'Dual-Timeline Past vs. Present Historical Mystery',
    districtName: "Civic Quarter & St Peter's Square",
    coverImage: '/covers/paranormal-ghost.jpg',
    accentHex: '#A78BFA',
    briefing:
      'Time has fractured across central Manchester. At each geofenced landmark, drag the Past vs. Present archival slider to compare Victorian photographs with the modern street and uncover the 4-digit temporal anchor.',
    resolutionSummary:
      'The 1894 temporal rift seals shut! Your dual-timeline investigation restored Manchester’s history to the present day.',
    codes: ['1894', '1912', '1938', '1967'],
    set: chronoSet,
  }),
  'The Reverse Heist': buildExtendedTrail({
    mode: 'The Reverse Heist',
    caseCode: 'STEALTH-00',
    title: 'Operation Silent Swap',
    subtitle: 'Stealth Infiltration & Virtual Laser Grid Bypass',
    districtName: "St Ann's Square & Deansgate",
    coverImage: '/covers/espionage-thriller.jpg',
    accentHex: '#FB7185',
    briefing:
      'Instead of stealing an artifact, your team must slip past virtual laser grids and plant a decoy undetected. Hack each sensor array at safe waypoints without losing your 3 Stealth Strikes.',
    resolutionSummary:
      'Flawless infiltration! The sensor grid never tripped, the decoy artifact is in place, and your team vanished into the Manchester crowd.',
    codes: ['4040', '7712', '3190', '9001'],
    set: heistSet,
  }),
  'AR Cryptozoology': buildExtendedTrail({
    mode: 'AR Cryptozoology',
    caseCode: 'CRYPTO-MX',
    title: 'Hidden Beasts of Manchester',
    subtitle: 'Urban Wildlife Habitat Scanner & Field Journal',
    districtName: 'Northern Quarter & Canals',
    coverImage: '/covers/scifi-outbreak.jpg',
    accentHex: '#34D399',
    briefing:
      'Mythical urban creatures live unseen among Manchester’s canals, mills, and stone arches. Follow compass pings to each habitat, stabilize your bio-scanner, and log every hidden entity into your Field Journal.',
    resolutionSummary:
      'Field Journal complete! Your squad documented Manchester’s rarest urban cryptids without disturbing a single habitat.',
    codes: ['2411', '6088', '5190', '8844'],
    set: cryptoSet,
  }),
  Risk: buildExtendedTrail({
    mode: 'Risk',
    caseCode: 'RISK-2T',
    title: 'Manchester Territory Control',
    subtitle: '2-Team Synchronous City Domination (Cloud Sync Preview)',
    districtName: 'All Manchester (10 Regions)',
    coverImage: '/covers/murder-mystery.jpg',
    accentHex: '#EF4444',
    briefing:
      'Two rival teams battle across 10 geofenced Manchester regions. Solve 1 sub-clue to claim a region, or finish all sub-clues to lock it permanently. Simultaneous raids trigger a Contested tie-breaker — first to lock 5 regions wins.',
    resolutionSummary:
      'Five Manchester regions locked! Your squad achieved total city-wide territory control.',
    codes: ['1001', '2002', '3003', '5005'],
    set: riskSet,
  }),
  'Asset Extraction': buildExtendedTrail({
    mode: 'Asset Extraction',
    caseCode: 'EXFIL-2P',
    title: 'Hot-Potato Courier Chase',
    subtitle: '2+ Team Dynamic Beacon Chase & Counter-Cipher Steal (Cloud Sync Preview)',
    districtName: 'Piccadilly, Ancoats & Civic Core',
    coverImage: '/covers/culinary-pub.jpg',
    accentHex: '#38BDF8',
    briefing:
      'A virtual encrypted asset drops at a random Manchester landmark. First team to decrypt takes possession while rival squads track 30-second sonar pings and move within 30m to steal it via a counter-cipher — with walking-speed safety limits enforced.',
    resolutionSummary:
      'Asset extracted! Your team outmaneuvered rival squads and held the beacon through final extraction.',
    codes: ['8080', '6420', '9150', '4400'],
    set: extractSet,
  }),
};
