// A short stamp from the contents of the site's own styles and scripts (src/*.css, brand/*.css, brand/*.js).
// Pages link them as /home.css?v=<stamp>, so after a change browsers fetch the new file instead of a cached
// copy that no longer matches the page (GitHub Pages lets browsers keep files for 10 minutes).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "../..");
const h = crypto.createHash("sha1");
for (const dir of ["src", "brand"]) {
  for (const f of fs.readdirSync(path.join(ROOT, dir)).sort()) if (/\.(css|js)$/.test(f)) h.update(fs.readFileSync(path.join(ROOT, dir, f)));
}
const V = h.digest("hex").slice(0, 8);
const v = href => `${href}?v=${V}`;

module.exports = { v, V };
