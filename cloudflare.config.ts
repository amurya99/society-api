import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "society-api",
    compatibilityDate: "2026-12-17",
	compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
    env: {
      WORLD: bindings.text("World"),
      HYPERDRIVE: bindings.hyperdrive({
        id: "e879a95daf924e05a3ab588dd90eae60",
      }),
	  JWT_SECRET: bindings.secret(),
    },
  },
});
