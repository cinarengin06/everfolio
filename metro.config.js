const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const nobleFolder = path.dirname(require.resolve("@noble/hashes/sha256"));

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Noble 1.8's browser map points its internal crypto import at a file that
  // is absent from its public exports. Use that same browser implementation.
  if (
    moduleName === "@noble/hashes/crypto" &&
    context.originModulePath.startsWith(nobleFolder + path.sep)
  ) {
    return { type: "sourceFile", filePath: path.join(nobleFolder, "crypto.js") };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
