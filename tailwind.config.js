/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#07090E',
          900: '#07090E',
          800: '#0C1018',
          700: '#121824',
        },
        gold: {
          DEFAULT: '#D4AF37',
          light: '#E6C866',
          dark: '#B38F24',
        },
        cyanGlow: {
          DEFAULT: '#38BDF8',
          soft: '#7DD3FC',
          deep: '#0284C7',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        gold: '0 0 24px rgba(212, 175, 55, 0.3)',
        cyan: '0 0 24px rgba(56, 189, 248, 0.28)',
      },
      backgroundImage: {
        'radial-obsidian':
          'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12), transparent 50%), radial-gradient(circle at 80% 30%, rgba(212, 175, 55, 0.09), transparent 45%)',
      },
    },
  },
  plugins: [],
};
