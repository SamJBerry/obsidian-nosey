import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
  // Build output and Node build scripts are not plugin code.
  globalIgnores([
    "node_modules",
    "build",
    "esbuild.config.mjs",
    "version-bump.mjs",
    "package-lock.json",
  ]),
  ...obsidianmd.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["eslint.config.*"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // minAppVersion is below 1.13, so display() is required; adding the
      // declarative getSettingDefinitions() too would duplicate the whole tab.
      "obsidianmd/settings-tab/prefer-setting-definitions": "off",
      // Off in the recommended config; the community review expects it.
      "obsidianmd/ui/sentence-case": [
        "warn",
        {
          // Replaces the built-in list, so it repeats the ones used here.
          brands: ["Nosey Block", "Live Preview", "Obsidian"],
        },
      ],
    },
  },
]);
