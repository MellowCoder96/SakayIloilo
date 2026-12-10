const { withDangerousMod } = require("expo/config-plugins");
const fs = require("node:fs/promises");
const path = require("node:path");

// React Native 0.83 uses Foojay 0.5, which relies on a JDK vendor removed in Gradle 9.
module.exports = function withGradle(config) {
  return withDangerousMod(config, ["android", async (mod) => {
    const file = path.join(mod.modRequest.platformProjectRoot, "gradle", "wrapper", "gradle-wrapper.properties");
    const settings = await fs.readFile(file, "utf8");
    await fs.writeFile(file, settings.replace(/gradle-[\d.]+-bin\.zip/, "gradle-8.14.3-bin.zip"));
    return mod;
  }]);
};
