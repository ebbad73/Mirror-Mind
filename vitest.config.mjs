import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url)).replace(/\\/g, "/");

export default defineConfig({
  test: {
    environment: "node",
    globals: true
  },
  resolve: {
    alias: [{ find: /^@\//, replacement: `${projectRoot}/` }]
  }
});
