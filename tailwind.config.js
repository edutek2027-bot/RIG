/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: { 50:'#f7f7f5',100:'#eeede9',200:'#dcdad3',300:'#bdbab0',400:'#94907f',500:'#6f6b5c',600:'#545145',700:'#3d3b33',800:'#282722',900:'#1a1916',950:'#11100e' },
        sage: { 50:'#f1f6f3',100:'#dceae2',200:'#b9d4c5',300:'#8fb8a2',400:'#64977d',500:'#477b62',600:'#36624e',700:'#2c4f40',800:'#253f34',900:'#1f342c' },
        amber: { 400:'#e0a84f', 500:'#c98d2e' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
