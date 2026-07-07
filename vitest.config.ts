import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/phase-02/setup.ts"],
    include: ["tests/phase-02/**/*.test.{ts,tsx}", "tests/phase-03/**/*.test.{ts,tsx}", "tests/phase-04/**/*.test.{ts,tsx}", "tests/phase-05/**/*.test.{ts,tsx}", "tests/phase-07/**/*.test.{ts,tsx}", "tests/phase-08/**/*.test.{ts,tsx}", "src/lib/services/__tests__/**/*.test.{ts,tsx}", "tests/phase-11/**/*.test.{ts,tsx}", "tests/phase-13/**/*.test.{ts,tsx}"],
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
