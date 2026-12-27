import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The tests start their own local database, so they don't need the server plugin.
  plugins: [react(), process.env.VITEST ? [] : cloudflare()],
  test: { include: ["tests/**/*.test.ts"] },
});
