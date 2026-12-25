// main.ts — entrypoint for the make.fun bounty
// "One Image: Dog Pretending It Never Touched the Sofa Cushion".
// Runs the pure-Node generator (generate.js) and writes the entry image
// to /output/entry.png. All paths are resolved from this file's own
// location (import.meta.url), never from the working directory.
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const generator = join(here, "generate.js");

const outDir = "/output";
const outPath = join(outDir, "entry.png");

mkdirSync(outDir, { recursive: true });

// The gate: a whole PNG, 1024x1024, at most 1 MiB.
function checkGate(path) {
  const buf = readFileSync(path);
  const size = statSync(path).size;
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(pngSig)) throw new Error("not a PNG");
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    throw new Error(`bad dimensions: ${width}x${height}`);
  }
  if (size > 1048576) throw new Error(`too large: ${size} bytes`);
  return { size, width, height };
}

execFile(process.execPath, [generator, outPath], (err, stdout, stderr) => {
  if (err) {
    console.error(stderr || err.message);
    process.exit(1);
  }
  console.log(stdout.trim());
  const gate = checkGate(outPath);
  console.log(`gate OK: ${gate.width}x${gate.height}, ${gate.size} bytes`);
  console.log(`entry written to ${outPath}`);
});
