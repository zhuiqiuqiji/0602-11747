/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,vue}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        rajdhani: ['Rajdhani', 'sans-serif'],
      },
      colors: {
        neon: {
          cyan: '#00fff5',
          pink: '#ff2d75',
          yellow: '#ffe600',
          blue: '#0088ff',
          dark: '#0a0e27',
        },
      },
    },
  },
  plugins: [],
};
