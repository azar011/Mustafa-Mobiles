import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#155EEF", // Primary Brand Blue
          foreground: "#ffffff",
          50: "#eff4ff",
          100: "#d1e0ff",
          600: "#155EEF",
          700: "#0040C1",
          800: "#1e293b",
          900: "#101828",
        },
        navy: {
          DEFAULT: "#101828", // Dark Navy Typography
          50: "#f8fafc",
          100: "#f1f5f9",
          700: "#344054",
          800: "#1d2939",
          900: "#101828",
          950: "#0c111d",
        },
        accent: {
          DEFAULT: "#155EEF", // Blue
          foreground: "#ffffff",
          50: "#eff4ff",
          100: "#d1e0ff",
          500: "#2970FF",
          600: "#155EEF",
          700: "#0040C1",
        },
        highlight: {
          DEFAULT: "#F79009", // Warning / Amber
          500: "#F79009",
          600: "#DC6803",
        },
        // one step darker so white text on it stays readable
        emerald: { 600: "#047857" },
        success: {
          DEFAULT: "#12B76A", // Success Green
          50: "#edfcf2",
          500: "#12B76A",
          600: "#039855",
        },
        surface: {
          DEFAULT: "#F8FAFC", // Light Gray background
          card: "#FFFFFF",
          border: "#E4E7EC",
        }
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "sans-serif"],
      },
      fontWeight: {
        black: "750",
        extrabold: "700",
        bold: "650",
      },
      borderRadius: {
        xl: "0.625rem",
        "2xl": "0.875rem",
        "3xl": "1.125rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
} satisfies Config;
