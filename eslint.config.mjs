import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import nextPlugin from "eslint-config-next";

export default tseslint.config(
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "**/dist/**",
      "**/coverage/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...nextPlugin,
  {
    // eslint-config-next's "next" entry ships a custom Babel-based parser
    // (for next/font and similar macros) that does not forward
    // parserOptions to @typescript-eslint/parser, so typed-linting rules
    // from recommendedTypeChecked can't get type information through it.
    // This project has no Babel-only syntax, so use typescript-eslint's
    // own parser for every file instead.
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // A booking is ALWAYS displayed in the place's timezone, never the
    // browser's (PRODUCT.md) — the single most likely way to break that
    // invariant on the front end is a stray `new Date()`, which resolves
    // in the viewer's local zone. Only lib/time may touch the global Date.
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "Date",
          message:
            "Use lib/time instead of the global Date — see lib/time/index.ts.",
        },
      ],
    },
  },
  {
    files: ["lib/time/**/*.ts"],
    rules: {
      "no-restricted-globals": "off",
    },
  },
  eslintConfigPrettier,
);
