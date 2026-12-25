const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Ensure the Android debug variant gets a packaged Metro bundle.
 * React Native skips JS bundling for variants listed in debuggableVariants.
 */
module.exports = function withBundledDebug(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    // The Expo template contains the word "debuggableVariants" in comments.
    // Detect only an active Gradle assignment, not a commented example.
    const hasActiveAssignment = /^\s*debuggableVariants\s*=/m.test(contents);

    if (!hasActiveAssignment) {
      const reactBlock = /^\s*react\s*\{\s*$/m;
      if (!reactBlock.test(contents)) {
        throw new Error('Could not find the React Native Gradle react { } block');
      }
      contents = contents.replace(reactBlock, (block) =>
        block + '\n    // Package JS in the debug APK; no Metro server required.\n    debuggableVariants = []'
      );
    } else {
      // Replace any active list assignment with an empty list.
      contents = contents.replace(
        /^\s*debuggableVariants\s*=.*$/m,
        '    // Package JS in the debug APK; no Metro server required.\n    debuggableVariants = []'
      );
    }

    config.modResults.contents = contents;
    return config;
  });
};
