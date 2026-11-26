import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    port: 5173,
    host: true, // bisa dibuka dari HP/PC lain di LAN (tes scan QR)
    proxy: {
      // Same-origin seperti production: cookie login jalan tanpa CORS
      "/api": { target: "http://localhost:4100", changeOrigin: true },
    },
  },
});
