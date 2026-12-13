/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink: '#101012', coal: '#17181a', smoke: '#8a8d91', silver: '#c9ccd1', mist: '#e8e9eb', paper: '#ececee' },
    fontFamily: { display: ['"Archivo"', 'sans-serif'], body: ['"Inter"', 'sans-serif'] },
  } },
  plugins: [],
}
