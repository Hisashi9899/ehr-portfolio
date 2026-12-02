/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        deep: "#070B14",
        panel: "#0D1420",
        paper: "#E8EFF8",
        muted: "#8A98AD",
        accent: "#35D0E0",
        rose: "#E08A8A",
      },
    },
  },
  plugins: [],
};
