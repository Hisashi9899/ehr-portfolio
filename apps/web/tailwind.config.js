/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f4f6f9",
        surface: "#ffffff",
        line: "#e6eaf0",
        ink: "#0f172a",
        muted: "#64748b",
        faint: "#94a3b8",
        brand: "#0d9488",
        "brand-strong": "#0f766e",
        "brand-soft": "#ccfbf1",
        "brand-deep": "#134e4a",
        "brand-deeper": "#0e3b38",
        ok: "#16a34a",
        "ok-soft": "#dcfce7",
        warn: "#d97706",
        "warn-soft": "#fef3c7",
        danger: "#dc2626",
        "danger-soft": "#fee2e2",
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)",
      },
    },
  },
  plugins: [],
};
