import { defineConfig, globalIgnores } from "eslint/config";
import { fixupConfigRules } from "@eslint/compat";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

export default defineConfig([
  ...fixupConfigRules([...nextVitals, ...nextTypeScript]),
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
