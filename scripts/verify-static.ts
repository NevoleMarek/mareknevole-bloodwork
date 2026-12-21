import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { health, vocabulary, trend, panels } from "../lib/public-data";
const read = (path: string) => readFileSync("out/" + path, "utf8");
const html = read("index.html");
assert.match(html, /<h1[^>]*>Bloodwork<\/h1>/);
assert(!html.includes("<footer"));
assert(
  !vocabulary.some((v) =>
    /urine|urinary|sediment|urinalysis/i.test(v.key + " " + v.label),
  ),
);
assert(!/rbc_sediment|wbc_sediment/i.test(html));
assert(
  !health.configs.some(
    (config) => config.metric === "running_ground_contact_time",
  ),
);
for (const name of ["robots.txt", "sitemap.xml", "404.html"])
  assert(read(name).length > 0);
for (const name of ["admin", "api", "private", "data", ".env", "admin.html"])
  assert(!existsSync("out/" + name));
assert.deepEqual(JSON.parse(read("health.json")), health);
assert.equal(readdirSync("out/trends").length, vocabulary.length);
for (const v of vocabulary)
  assert.deepEqual(JSON.parse(read("trends/" + v.key + ".json")), {
    points: trend(v.key),
  });
assert(
  !readdirSync("out", { recursive: true, encoding: "utf8" }).some(
    (path) =>
      /\.(sql|db|xml|zip|pdf|sqlite)$/i.test(path) && path !== "sitemap.xml",
  ),
);
console.log(
  "Verified",
  panels.length,
  "panels,",
  vocabulary.length,
  "trend files and",
  health.metrics.length,
  "daily values",
);
