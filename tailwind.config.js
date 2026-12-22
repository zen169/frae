/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Nunito"', '"Quicksand"', 'ui-rounded', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};

