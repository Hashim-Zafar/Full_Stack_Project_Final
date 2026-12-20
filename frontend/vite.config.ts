import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // maplibre-gl is lazy-loaded only when a map is opened; it is large by nature.
  build: { chunkSizeWarningLimit: 1100 },
});
