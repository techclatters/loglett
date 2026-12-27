import react from "@vitejs/plugin-react"
import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      // Plasmo's `~` maps to `src/` (e.g. `~lib/time` → `src/lib/time`).
      { find: /^~/, replacement: path.resolve(__dirname, "./src") + "/" }
    ]
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: [
        "src/lib/**/*.ts",
        "src/db/**/*.ts",
        "src/constants/**/*.ts",
        "src/theme/**/*.ts",
        "src/store/**/*.ts"
      ],
      // Test files, type-only declarations, and schema/migration infra aren't
      // part of the unit-testable app logic.
      exclude: [
        "src/db/types.ts",
        "src/db/db.ts",
        "**/*.test.{ts,tsx}",
        "**/*.spec.{ts,tsx}",
        "**/node_modules/**",
        "coverage/**",
        "**/*.d.ts"
      ],
      reporter: ["text", "html"]
    }
  }
})
