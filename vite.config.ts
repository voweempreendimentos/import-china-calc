import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" permite publicar em subpasta (ex.: GitHub Pages /import-china-calc/)
export default defineConfig({ base: "./", plugins: [react()] });
