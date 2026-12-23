// The fingerprint decides which builds an over-the-air update fits. These don't
// affect the native app, so changing them shouldn't cut installed builds off.
/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  sourceSkips: ["GitIgnore", "PackageJsonScriptsAll"],
};
