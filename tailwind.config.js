/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#090D12',
        surface: '#121922',
        card: '#192330',
        hairline: '#263547',
        slatebg: {
          DEFAULT: '#090D12',
          elevated: '#121922',
          card: '#192330',
          border: '#263547',
        },
        cyanaccent: {
          DEFAULT: '#2DD4BF',
          bright: '#5EEAD4',
          dim: '#14B8A6',
        },
      },
      fontFamily: {
        display: ['"Fredoka"', '"Nunito"', 'system-ui', 'sans-serif'],
        sans: ['"Nunito"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      minHeight: {
        touch: '48px',
      },
      minWidth: {
        touch: '48px',
      },
    },
  },
  plugins: [],
};
