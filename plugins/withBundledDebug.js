const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Keep the Android debug variant debuggable for developer tooling, but ask
 * React Native to embed the JS bundle so the installed APK does not need Metro.
 */
module.exports = function withBundledDebug(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes('debuggableVariants')) {
      if (!/react\s*\{/.test(contents)) {
        throw new Error('Could not find the React Native Gradle react { } block');
      }
      contents = contents.replace(/react\s*\{/, (block) =>
        block + "\n    // Embed JavaScript in debug APKs so Metro is not required.\n    debuggableVariants = []"
      );
    }

    config.modResults.contents = contents;
    return config;
  });
};
