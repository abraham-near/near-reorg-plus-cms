#!/usr/bin/env node
// Foundation's orbit art (Figma 1202:610): the disc's dot field (A1_puntos) is ~970 KB of dot subpaths. This swaps it for one iso-lattice <pattern>
// (same dots, same pitch, same origin) before scripts/iso-clean.mjs:
//   node scripts/iso-prep-foundation.mjs <figma-export.svg> <out.svg>
//   node scripts/iso-clean.mjs <out.svg> src/components/foundation/e/orbit-art.ts foundation
import { readFileSync, writeFileSync } from "node:fs";

const [, , inp, out] = process.argv;
let s = readFileSync(inp, "utf8");
const a = s.indexOf('<g id="A1_puntos">');
const re = /<g\b[^>]*?>|<\/g>/g; re.lastIndex = a;
let depth = 0, end = -1, m;
while ((m = re.exec(s))) {
  if (m[0] === "</g>") { depth--; if (!depth) { end = re.lastIndex; break; } }
  else if (!m[0].endsWith("/>")) depth++;
}
if (a < 0 || end < 0) throw new Error("A1_puntos not found");
s = s.slice(0, a) + '<g id="A1_puntos"><rect x="-60" y="120" width="1620" height="920" fill="url(#pts)"/></g>' + s.slice(end);
s = s.replace(/<path id="stroke4_1030_187"[^>]*\/>\n?/, "");   // the dots' own geometry, now unused
// the lattice, read off the export: dots r 1.534, the first at (728.98, 132.74), neighbours ±(22.583, 13.04)
const R = 1.534, X0 = 728.983, Y0 = 132.737, DX = 45.166, DY = 26.08;
const pat = `<pattern id="pts" patternUnits="userSpaceOnUse" x="${X0}" y="${Y0}" width="${DX}" height="${DY}"><g fill="#111111" fill-opacity="0.28">` +
  `<circle r="${R}"/><circle cx="${DX}" r="${R}"/><circle cy="${DY}" r="${R}"/><circle cx="${DX}" cy="${DY}" r="${R}"/><circle cx="${DX / 2}" cy="${DY / 2}" r="${R}"/></g></pattern>`;
s = s.replace("<defs>", "<defs>\n" + pat);
writeFileSync(out, s);
console.log(`${out}: ${(s.length / 1024).toFixed(1)} KB`);
