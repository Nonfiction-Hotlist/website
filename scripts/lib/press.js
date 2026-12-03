// A press link's id: the name of its thumbnail in content/press-img/ (scripts/press-images.js).
const crypto = require("crypto");
const pressId = link => crypto.createHash("sha1").update(link).digest("hex").slice(0, 12);
module.exports = { pressId };
