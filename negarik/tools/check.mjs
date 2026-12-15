#!/usr/bin/env node
// Negarik Audio · checks that every id in negarik/motion-sfx.json still exists in index.json
// and that every style's music moods exist.
// Exit code 1 on any problem, so the daily workflow fails loudly instead of shipping a broken map.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const index = JSON.parse(fs.readFileSync(path.join(root, "index.json"), "utf8"));
const map = JSON.parse(fs.readFileSync(path.join(root, "negarik/motion-sfx.json"), "utf8"));

const sfxIds = new Set(index.sfx.map((x) => x.id));
const moods = new Set(index.music.map((x) => x.id.split("/")[1]));
const motionIds = new Set(map.motions.map((m) => m.id));
const problems = [];

for (const m of map.motions) {
  if (!map.sync[m.sync]) problems.push(`motion ${m.id}: unknown sync "${m.sync}"`);
  for (const id of m.sfx) if (!sfxIds.has(id)) problems.push(`motion ${m.id}: missing ${id}`);
}
for (const [name, s] of Object.entries(map.styles)) {
  for (const mood of s.music) if (!moods.has(mood)) problems.push(`style ${name}: unknown music mood ${mood}`);
  for (const mo of s.motions) if (!motionIds.has(mo)) problems.push(`style ${name}: unknown motion ${mo}`);
}

const total = map.motions.reduce((n, m) => n + m.sfx.length, 0);
if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ ${map.motions.length} motions (${total} sfx links) and ${Object.keys(map.styles).length} styles OK · library: ${sfxIds.size} sfx, ${index.music.length} tracks`);

// Verify each advertised asset and licence reference without modifying the checkout.
const ids = new Set();
for (const item of [...index.sfx, ...index.music]) {
  if (ids.has(item.id)) throw new Error("Duplicate audio id: " + item.id);
  ids.add(item.id);
  if (!Object.hasOwn(index.sources, item.pack)) throw new Error("Missing source for " + item.id);
  for (const file of [item.file, item.cues].filter(Boolean)) {
    const target = path.resolve(root, file);
    if (!target.startsWith(root + path.sep) || !fs.statSync(target).isFile() || !fs.statSync(target).size)
      throw new Error("Invalid library file: " + file);
  }
}
console.log("Verified " + ids.size + " audio entries.");
