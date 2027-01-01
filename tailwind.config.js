/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Quicksand'", "sans-serif"],
        serif: ["Source Serif 4", "Georgia", "serif"],
        mono: ["Consolas", "'Courier New'", "monospace"],
      },
      colors: {
        ink: {
          black: "#000000",
          deep: "#040404",
          DEFAULT: "#090909",
          soft: "#0A0A0A",
        },
        mono: {
          grey: "#888888",
          muted: "#BCBCBC",
          borderStrong: "#BEBEBE",
          borderMid: "#C5C5C5",
          borderLight: "#C6C6C6",
          borderAlt: "#C7C7C7",
          line: "#E5E5E5",
          lineSubtle: "#F0F0F2",
          hover: "#F4F4F7",
          disabled: "#F5F6F7",
          alt: "#F5F6F8",
          secondary: "#FBFBFB",
          card: "#FDFDFD",
          whiteWarm: "#FFFFFD",
          whiteSoft: "#FFFFFE",
          white: "#FFFFFF",
        },
      },
      borderRadius: {
        xs: "6px",
        control: "8px",
        card: "10px",
        container: "12px",
        modal: "14px",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(9, 9, 9, 0.04)",
        sm: "0 1px 3px 0 rgba(9, 9, 9, 0.06), 0 1px 2px -1px rgba(9, 9, 9, 0.03)",
        md: "0 4px 12px -2px rgba(9, 9, 9, 0.08), 0 2px 4px -2px rgba(9, 9, 9, 0.04)",
        sheet: "0 1px 3px rgba(9, 9, 9, 0.07), 0 0 0 1px rgba(9, 9, 9, 0.06)",
      },
      transitionDuration: {
        ui: "180ms",
      },
    },
  },
  plugins: [],
};
