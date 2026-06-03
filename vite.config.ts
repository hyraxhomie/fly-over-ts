import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // OpenSky only allows its own origin via CORS, so browser calls must be
      // proxied. /opensky/api/... → https://opensky-network.org/api/...
      "/opensky": {
        target: "https://opensky-network.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/opensky/, ""),
      },
    },
  },
});
