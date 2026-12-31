import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // Policy pages list their sections as [title, body] pairs. Those are not lists of children, so they need no keys.
  { files: ["src/app/(site)/{docs,terms,privacy,guidelines,digital-gifts,physical-gifts,year-end,refunds,about,data-deletion,contact}/page.tsx"], rules: { "react/jsx-key": "off" } },
]);

export default eslintConfig;
