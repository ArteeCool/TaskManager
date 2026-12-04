import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API_TARGET = process.env.API_PROXY_TARGET || "http://localhost:5678";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    allowedHosts: ["arteecool.com.ua", "www.arteecool.com.ua"],
    proxy: {
      "/api": { target: API_TARGET, changeOrigin: true },
      "/socket.io": { target: API_TARGET, changeOrigin: true, ws: true },
    },
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
