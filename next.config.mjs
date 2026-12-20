// The app loads from file://, so every asset path has to be relative.
// With assetPrefix "." Next gives the CSS extractor a public path of "./_next/",
// and url() in a stylesheet resolves against the stylesheet itself
// (_next/static/css/). Fonts then point to _next/static/css/_next/static/media.
// From the css folder, "../../" is _next/, which works on file:// and http.
function relativeCssAssets(rules) {
  for (const rule of rules ?? []) {
    if (!rule || typeof rule !== "object") continue;
    for (const use of [rule.use, rule.oneOf, rule.rules].flat()) {
      if (use && typeof use === "object" && use.options?.publicPath === "./_next/" && /mini-css-extract|css-extract/i.test(String(use.loader)))
        use.options = { ...use.options, publicPath: "../../" };
    }
    relativeCssAssets(rule.oneOf);
    relativeCssAssets(rule.rules);
    if (Array.isArray(rule.use)) relativeCssAssets(rule.use);
  }
}

export default {
  output: "export",
  assetPrefix: ".",
  devIndicators: false,
  webpack(config, { isServer }) {
    if (!isServer) relativeCssAssets(config.module.rules);
    return config;
  },
};
