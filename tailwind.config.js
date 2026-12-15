/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Tahoma', 'Geneva', 'Verdana', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#002B45',
          teal: '#45B4AA',
          gray: '#C4C7C8',
        }
      }
    },
  },
  plugins: [],
}
