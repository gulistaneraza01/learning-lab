import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // ws: true so socket.io's websocket upgrade under /api/socket.io is proxied too
      "/api": { target: "http://localhost:3000", ws: true },
    },
  },
});
