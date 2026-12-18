import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sidebar: { DEFAULT: "#0f172a", active: "#1e293b", muted: "#cbd5e1", faint: "#64748b" },
        app: "#f4f5f7",
        card: { DEFAULT: "#ffffff", border: "#e5e7eb" },
        ink: { DEFAULT: "#111827", secondary: "#6b7280" },
        primary: { DEFAULT: "#16a34a", hover: "#15803d" },
        logo: "#22c55e",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "12px",
        tile: "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.04)",
        panel: "0 12px 40px rgba(0,0,0,.15)",
      },
    },
  },
  plugins: [],
};

export default config;
