/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      backgroundImage: {
        main: 'radial-gradient(circle at 10% 20%, rgba(34, 197, 94, 0.23), transparent 50%), radial-gradient(circle at 90% 10%, rgba(245, 158, 11, 0.2), transparent 40%), linear-gradient(160deg, #020617 0%, #0f172a 45%, #1e293b 100%)'
      }
    }
  },
  plugins: []
};
