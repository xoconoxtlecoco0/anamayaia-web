import { defineConfig } from "vitest/config";
import path from "node:path";

// Las pruebas unitarias usan el mismo alias "@/" que la aplicación.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { include: ["tests/**/*.test.ts"] },
});
