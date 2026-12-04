// Runs from the "version" npm script during `npm version patch|minor|major`.
// Copies the new version into manifest.json and records it in versions.json.
// Obsidian requires the release tag to equal manifest.json's version.
import { readFileSync, writeFileSync } from "fs";

const targetVersion = process.env.npm_package_version;
if (!targetVersion) {
  console.error(
    "version-bump.mjs: npm_package_version is not set. Run `npm version patch|minor|major` instead of running this script directly."
  );
  process.exit(1);
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, data) =>
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");

const manifest = readJson("manifest.json");
manifest.version = targetVersion;
writeJson("manifest.json", manifest);

// versions.json maps each plugin version to the minimum Obsidian version it
// needs. Obsidian uses it to offer older users a compatible release.
const versions = readJson("versions.json");
if (!(targetVersion in versions)) {
  versions[targetVersion] = manifest.minAppVersion;
  writeJson("versions.json", versions);
}
