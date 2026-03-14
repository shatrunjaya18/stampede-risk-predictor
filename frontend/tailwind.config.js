/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#080809',
        surface: '#0f0f12',
        panel: '#141418',
        border: '#252530',
        accent: '#ff4500',
        warn: '#ffb800',
        safe: '#00d68f',
        info: '#4da6ff',
        critical: '#ff2244',
        muted: '#555568',
        india: '#ff9900',
      },
      fontFamily: {
        mono: ['"Share Tech Mono"', 'monospace'],
        display: ['"Bebas Neue"', 'cursive'],
        body: ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
