/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        background: '#ffffff',
        surface: '#f9fafb',
        primary: '#111827',
        secondary: '#6b7280',
        accent: '#3b82f6', 
      }
    },
  },
  plugins: [],
}
