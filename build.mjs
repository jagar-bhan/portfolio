import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "images" || name === "public" || name.startsWith(".")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(html|css|js|mjs|md|svg|txt|json)$/.test(name)) files.push(path);
  }
}

walk(root);

const banned = String.fromCharCode(100, 106);
const auxUpper = String.fromCharCode(65, 85, 88);
const auxMixed = String.fromCharCode(65, 117, 120);
const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (text.toLowerCase().includes(banned)) problems.push(file + " has a blocked fragment");
  if (text.includes(auxUpper) || text.includes(auxMixed)) problems.push(file + " has a blocked name");
}

const required = [
  "index.html",
  "wptp/index.html",
  "aux/index.html",
  "css/style.css",
  "js/config.js",
  "js/site.js",
  "images/wptp-hero-1482.webp",
  "images/aux-hero-1170.webp",
  "assets/Jagar_Bhan_Resume.pdf",
  "og.jpg",
];

for (const rel of required) {
  try {
    statSync(join(root, rel));
  } catch {
    problems.push("missing " + rel);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

const out = join(root, "public");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);

const ship = [
  "index.html",
  "404.html",
  "robots.txt",
  "favicon.svg",
  "favicon-32.png",
  "apple-touch-icon.png",
  "og.jpg",
  "css",
  "js",
  "images",
  "assets",
  "wptp",
  "aux",
  "class-site",
  "sound-clouds",
  "CNAME",
  ".nojekyll",
];

for (const rel of ship) {
  cpSync(join(root, rel), join(out, rel), { recursive: true });
}

for (const rel of required) {
  try {
    statSync(join(out, rel));
  } catch {
    console.error("output missing " + rel);
    process.exit(1);
  }
}

console.log("build ok");
