import { cp, rm, stat, readdir } from "node:fs/promises";

const source = new URL("../public/", import.meta.url);
const output = new URL("../dist/", import.meta.url);
const files = await readdir(source, { recursive: true });
for (const file of files) {
  if (file.split("/").some(part => part.startsWith("."))) {
    throw new Error("Unexpected hidden file in public: " + file);
  }
}
for (const file of ["index.html", "game.js", "game.css", "sw.js", "manifest.webmanifest"]) {
  const entry = await stat(new URL(file, source));
  if (!entry.isFile() || !entry.size) throw new Error("Missing game file: " + file);
}
await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true });
console.log("Built dist/index.html and game assets from public/");
