import { defineConfig } from "vite";
import vinext, { type VinextOptions } from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { responseStoreAdapter } from "@vinext/cloudflare/cache/response-store-adapter";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

export default defineConfig({
  plugins: [
    // Vinext's adapter descriptors declare `options?: undefined`, which clashes
    // with this repo's exactOptionalPropertyTypes. Keep the inline literals so
    // vinext-cloudflare's deploy config scan detects the image optimizer.
    vinext({
      cache: responseStoreAdapter({ mode: "self-contained" }),
      images: { optimizer: imagesOptimizer() },
    } as unknown as VinextOptions),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
