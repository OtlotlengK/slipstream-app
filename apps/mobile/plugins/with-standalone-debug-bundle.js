const { withAppBuildGradle } = require("@expo/config-plugins");

module.exports = function withStandaloneDebugBundle(config) {
  return withAppBuildGradle(config, (config) => {
    const contents = config.modResults.contents;
    if (!/react\\s*\\{/.test(contents)) {
      throw new Error("Could not find the React Native Gradle react block");
    }
    if (/debuggableVariants\\s*=\\s*\\[\\s*\\]/.test(contents)) {
      return config;
    }
    config.modResults.contents = contents.replace(
      /(react\\s*\\{)/,
      "$1\\n    // Bundle JavaScript into debug APKs so they run without Metro.\\n    debuggableVariants = []"
    );
    return config;
  });
};
