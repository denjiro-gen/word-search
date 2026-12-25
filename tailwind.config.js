/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0B1020',
          secondary: '#121A2B',
          card: '#182338',
          elevated: '#1E2C47',
        },
        accent: {
          primary: '#7C5CFC',
          secondary: '#39D5C8',
          highlight: '#FFD166',
        },
        txt: {
          main: '#F8FAFC',
          secondary: '#94A3B8',
        },
        status: {
          success: '#34D399',
          error: '#FB7185',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(3, 7, 18, 0.45)',
        card: '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
        accent: '0 8px 24px -6px rgba(124, 92, 252, 0.45)',
      },
    },
  },
  plugins: [],
};
