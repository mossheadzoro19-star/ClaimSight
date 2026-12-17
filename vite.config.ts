import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base "./" lets the built site work from any host path (Cloudflare Pages, Netlify, Vercel, GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "node" },
});
