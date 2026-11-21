import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { courseOgPage } from "./vite-plugins/courseOgPage";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), courseOgPage()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
