/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        esfacil: {
          blue: '#1D4ED8',
          'blue-bright': '#2563EB',
          sky: '#93C5FD',
          orange: '#F97316',
          coral: '#EA580C',
          ink: '#0F172A',
          muted: '#64748B',
          canvas: '#F8FAFC',
          border: '#E2E8F0',
        },
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 4px 16px -2px rgba(15, 23, 42, 0.05)',
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.03)',
        glow: '0 8px 24px -6px rgba(37, 99, 235, 0.28)',
        'glow-orange': '0 8px 24px -6px rgba(249, 115, 22, 0.25)',
      },
    },
  },
  plugins: [],
};
