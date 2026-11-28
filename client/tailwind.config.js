/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: '#F6F7F3',
        ink: { DEFAULT: '#10302B', 700: '#1B4A42', 500: '#2F6B5F', 200: '#B9CFC9', 100: '#DCE8E4', 50: '#EEF4F2' },
        seal: { DEFAULT: '#E8A317', 600: '#C98A0B', 100: '#FBEFCF' },
      },
    },
  },
  plugins: [],
};
