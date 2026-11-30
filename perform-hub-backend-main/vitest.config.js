import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    globalSetup: ["tests/globalSetup.js"],
    setupFiles: ["tests/setup.js"],
    // Starting the in-memory MongoDB can take a while the first time
    hookTimeout: 120_000,
    testTimeout: 20_000,
  },
})
