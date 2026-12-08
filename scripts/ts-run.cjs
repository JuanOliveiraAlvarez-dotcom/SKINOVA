// Runs a TypeScript file of this project in plain Node (used by the generator scripts).
// Usage: node scripts/ts-run.cjs scripts/some-script.ts
const path = require("path");
const Module = require("module");
const root = path.join(__dirname, "..");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith("@/")) request = path.join(root, request.slice(2));
  return resolve.call(this, request, ...rest);
};
require("sucrase/register/ts");
require(path.resolve(process.argv[2]));
