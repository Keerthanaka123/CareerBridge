/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071326',
          900: '#0B1D3A',
          800: '#102A4C',
          700: '#1B3B66',
          600: '#2A4E7F',
        },
        ivory: {
          50: '#FDFBF7',
          100: '#FAF7F2',
          200: '#F3ECE1',
          300: '#E7DCCB',
        },
        gold: {
          300: '#E6C97A',
          400: '#D4AF37',
          500: '#C59B43',
          600: '#A47D2C',
        },
        charcoal: {
          800: '#1E293B',
          700: '#334155',
          500: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        premium: '0 10px 30px -10px rgba(11, 29, 58, 0.12)',
        gold: '0 8px 24px -6px rgba(197, 155, 67, 0.35)',
      },
    },
  },
  plugins: [],
};
