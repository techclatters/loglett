/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--c-bg) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        surface2: "rgb(var(--c-surface-2) / <alpha-value>)",
        ink: "rgb(var(--c-text) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        accentsoft: "rgb(var(--c-accent-soft) / <alpha-value>)",
        sage: "rgb(var(--c-sage) / <alpha-value>)",
        sagesoft: "rgb(var(--c-sage-soft) / <alpha-value>)"
      },
      fontFamily: {
        handwriting: [
          "Caveat",
          "Segoe Print",
          "Comic Sans MS",
          "Chalkboard SE",
          "cursive"
        ],
        sans: [
          "Nunito",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif"
        ]
      },
      boxShadow: {
        card: "0 1px 2px rgb(0 0 0 / 0.05), 0 4px 14px rgb(0 0 0 / 0.06)",
        lift: "0 2px 4px rgb(0 0 0 / 0.06), 0 10px 24px rgb(0 0 0 / 0.10)"
      }
    }
  },
  plugins: []
}
