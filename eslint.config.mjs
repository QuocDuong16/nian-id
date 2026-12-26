import { defineConfig, globalIgnores } from "eslint/config";
import { fixupConfigRules } from "@eslint/compat";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

export default defineConfig([
  ...fixupConfigRules([...nextVitals, ...nextTypeScript]),
  {
    rules: {
      // Static cover plates use plain <img srcSet> (see plateSrcSet in
      // editorial-meta.ts): next/image's unoptimized branch preloads only the
      // 1200w src, which double-downloads beside the chosen candidate, and its
      // ImageProps type rejects srcSet.
      "@next/next/no-img-element": "off",
    },
  },
  eslintConfigPrettier,
  globalIgnores([
    ".next/**",
    ".cloudflare/**",
    ".vinext/**",
    "dist/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);
