import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        app: "#F7F7F8",
        card: { DEFAULT: "#FFFFFF", border: "#E5E7EB" },
        hairline: "#F1F1F1",
        ink: { DEFAULT: "#111111", secondary: "#6B7280", muted: "#9CA3AF" },
        primary: { DEFAULT: "#16A34A", hover: "#15803D", soft: "#F0FDF4" },
        late: { DEFAULT: "#B91C1C", soft: "#FEF2F2" },
        clarify: { DEFAULT: "#B45309", soft: "#FFFBEB" },
        quiet: "#F3F4F6",
        logo: "#16A34A",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        tile: "20px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(17,17,17,.03)",
        panel: "0 16px 48px rgba(17,17,17,.14)",
        sheet: "0 -8px 40px rgba(17,17,17,.12)",
      },
    },
  },
  plugins: [],
};

export default config;
