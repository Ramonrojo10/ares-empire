import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE_URL } from "./src/config.ts";

export default defineConfig({
  site: SITE_URL,
  output: "static",
  integrations: [sitemap()],
  server: { host: true, port: 4321 },
  devToolbar: { enabled: false },
});
