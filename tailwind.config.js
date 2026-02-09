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
          '0%, 100%': { backgroundColor: 'transparent' },
          '50%': { backgroundColor: 'rgba(251, 146, 60, 0.2)' },
        }
      }
    },
  },
  plugins: [],
}
