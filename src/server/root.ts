// Where MarkDrawDown's own files are: the package folder, two levels above both src/server/ and the built dist/node/.
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "..", "..");
export const DIST = path.join(ROOT, "dist");
export const formatGuide = () => fs.readFileSync(path.join(ROOT, "FORMAT.md"), "utf8");
