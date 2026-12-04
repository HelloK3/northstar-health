import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/*
 * Vitest runs the UNIT and COMPONENT tests (files ending in .test.ts / .test.tsx).
 * jsdom is a simulated browser, so components can render without a real one.
 * The Playwright end-to-end tests in /e2e use a real browser and run separately.
 */
export default defineConfig({
  plugins: [react()],
  // Lets tests use the same "@/..." import paths as the app (from tsconfig.json)
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
