/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'ag-electric-blue': '#2D6BFF',
        'ag-sunny-yellow': '#FFD93D',
        'ag-soft-blue': '#E8F0FF',
        'ag-coral-red': '#FF6B6B',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}