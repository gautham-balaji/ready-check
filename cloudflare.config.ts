import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "ready-check",
    compatibilityDate: "2026-12-01",
    entrypoint: "src/server/worker.ts",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      DB: bindings.d1({ name: "ready-check" }),
    },
  },
});
