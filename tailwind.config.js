/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      animation: {
        'flash-orange': 'flash-orange 1s infinite',
      },
      keyframes: {
        'flash-orange': {
        'flash-orange': {
          '0%, 100%': { backgroundColor: '#f8fafc' },
          '50%': { backgroundColor: '#fdba74' }, /* orange-300 - much more visible */
        }
        }
      }
    },
  },
  plugins: [],
}
