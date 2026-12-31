import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

// https://astro.build/config
export default defineConfig({
  integrations: [
    starlight({
      title: "Karma Bot",
      social: {
        github: "https://github.com/withastro/starlight",
      },
      sidebar: [
        {
          label: "General",
          items: [
            { label: "Getting Started", link: "getting-started" },
            { label: "Configuration", link: "configuration" },
          ],
        },
        {
          label: "Guides",
          autogenerate: { directory: "guides" },
        },
        {
          label: "Reference",
          autogenerate: { directory: "reference" },
        },
      ],
    }),
  ],
});
