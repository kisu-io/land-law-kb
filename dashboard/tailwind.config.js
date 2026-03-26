/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#1a5276', light: '#2980b9', dark: '#154360' },
        gold: { DEFAULT: '#d4ac0d', light: '#f1c40f' },
      },
    },
  },
  plugins: [],
};
