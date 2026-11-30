import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Serves /api/graphql during development, so one command runs everything.
const api = {
  name: "dev-api",
  configureServer(server) {
    server.middlewares.use("/api/graphql", async (req, res) => {
      const { default: handler } = await server.ssrLoadModule("/server/handler.js");
      await handler(req, res);
    });
  }
};

export default defineConfig(({ mode }) => {
  // Server keys from .env. They are never exposed to browser code.
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
    process.env[key] ??= value;
  }
  return { plugins: [react(), api] };
});
