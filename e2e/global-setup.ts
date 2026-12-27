import { execSync } from "node:child_process"

/** Build the extension once before the E2E run so tests load a fresh build. */
export default function globalSetup(): void {
  execSync("npx plasmo build", { stdio: "inherit" })
}
