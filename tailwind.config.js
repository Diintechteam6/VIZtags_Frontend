/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        serif: ['Poppins', 'sans-serif'],
      },
      colors: {
        oxblood: '#5A010E',
        oat: '#F2E6D4',
        sun: '#F5C542',
        brand: {
          50: '#F2E6D4',
          100: '#EAD8BE',
          500: '#F5C542',
          600: '#5A010E',
          700: '#45010B',
          900: '#2E0007',
        },
      },
    },
  },
  plugins: [],
};
