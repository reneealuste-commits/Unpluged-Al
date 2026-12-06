import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const frameAncestors = {
  "Content-Security-Policy": "frame-ancestors *",
};

export default defineConfig({
  plugins: [react()],
  base: "/",
  build: {
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
  server: {
    host: true,
    port: 5173,
    headers: frameAncestors,
  },
  preview: {
    host: true,
    port: 4173,
    headers: frameAncestors,
  },
});
