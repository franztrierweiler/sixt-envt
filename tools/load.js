// Charge dans Node les scripts de index.html, dans le même ordre (main.js excepté) : une seule liste fait foi.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
module.exports = function load() {
  globalThis.SX = globalThis.SX || {};
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) if (!m[1].endsWith('main.js')) require(path.join(ROOT, m[1]));
  return globalThis.SX;
};
