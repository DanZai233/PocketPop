import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

// The shipped HTML must be useful before the supplementary zones arrive.
// Verify the data blocks as JSON without executing any page scripts.
const page = await readFile(resolve(projectRoot, 'standalone/PocketPop.html'), 'utf8')
const sampleBank = JSON.parse(await readFile(resolve(projectRoot, 'samples.json'), 'utf8'))
const initial = page.match(/<script>globalThis\.__ppSamples=(.*?)<\/script>/)
assert.ok(initial, 'missing starter bank')
const combined = JSON.parse(initial[1])
assert.deepEqual(Object.keys(combined), Object.keys(sampleBank))
assert.ok(Object.values(combined).every((rows) => rows.length > 0))
const batches = /<script>globalThis\.__ppSamples\[("[a-z]+")\]\.push\(\.\.\.(.*?)\)<\/script>/g
for (const [, key, data] of page.matchAll(batches)) combined[JSON.parse(key)].push(...JSON.parse(data))
const sort = (a,b) => a.key - b.key || (a.layer || '').localeCompare(b.layer || '')
for (const name of Object.keys(sampleBank)) assert.deepEqual(combined[name].sort(sort), sampleBank[name].sort(sort))
console.log('Verified progressive and complete sample banks')
