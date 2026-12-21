const { resolve } = require("node:path");

module.exports = function mdxDependencies(source) {
  for (const plugin of [
    "remark-page-metadata.mjs",
    "remark-public-names.mjs",
    "../src/i18n/rehype-translated-ids.ts",
  ]) {
    this.addDependency(resolve(__dirname, plugin));
  }
  return source;
};
