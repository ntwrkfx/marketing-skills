#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const registry = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(registry, "index.json"), "utf8"));
const template = join(registry, "scaffold", "files");
const version = "0.3.0";

function die(message) { throw new Error(message); }
function readJson(path) { return JSON.parse(readFileSync(path, "utf8")); }
function flags(args) {
  const options = { positional: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (["--name", "--dir", "--project"].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith("--")) die("Missing value for " + arg);
      options[arg.slice(2)] = args[++i];
    } else if (arg.startsWith("--")) die("Unknown option: " + arg);
    else options.positional.push(arg);
  }
  return options;
}
function safePath(parent, subpath) {
  const target = resolve(parent, subpath);
  if (!target.startsWith(resolve(parent) + sep)) die("Invalid registry entry path: " + subpath);
  return target;
}
function copyTemplate(from, to, slug, name) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.name === "graphed.yaml" && from === template) continue; // Legacy hosted manifest.
    const targetName = entry.name === "gitignore" ? ".gitignore"
      : entry.name === "dockerignore" ? ".dockerignore" : entry.name;
    const source = join(from, entry.name), target = join(to, targetName);
    if (entry.isDirectory()) copyTemplate(source, target, slug, name);
    else if (entry.isFile()) {
      const text = readFileSync(source, "utf8")
        .replaceAll("__PROJECT_SLUG__", slug)
        .replaceAll("__PROJECT_NAME__", name);
      writeFileSync(target, text);
    } else die("Unsupported template entry: " + source);
  }
}
function init(args) {
  const opts = flags(args);
  if (opts.positional.length !== 1) die("Usage: init <slug> [--name NAME] [--dir PATH]");
  const slug = opts.positional[0];
  if (!/^[a-z0-9](?:[a-z0-9-]{0,39}[a-z0-9])?$/.test(slug)) {
    die("Slug must contain lowercase letters, digits and inner dashes (max 41 chars)");
  }
  const name = opts.name || slug.split("-").map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" ");
  const target = resolve(opts.dir || slug);
  if (existsSync(target)) die("Refusing to overwrite existing path: " + target);
  copyTemplate(template, target, slug, name);
  const env = join(target, "env.example");
  writeFileSync(join(target, ".env"), readFileSync(env, "utf8"), { flag: "wx", mode: 0o600 });
  writeFileSync(join(target, "marketing.local.json"), JSON.stringify({
    schemaVersion: 1, scaffoldVersion: version, project: { slug, name },
  }, null, 2) + "\n");
  console.log("Created " + target);
  console.log("Next: cd " + target + " && docker compose up -d --wait postgres && npm install && npm run db:migrate && npm run dev");
}
function list() {
  for (const plugin of catalog.plugins) console.log("plugin  " + plugin.name + "  [legacy runtime dependencies]");
  for (const skill of catalog.skills) console.log("skill   " + skill.name + "  [review external dependencies]");
  console.log("Staging does not make a legacy capability self-hosted.");
}
function validate() {
  let checked = 0;
  for (const entry of catalog.scaffolds) {
    if (!existsSync(safePath(registry, entry.path + "/scaffold.yaml"))) die("Missing scaffold: " + entry.path);
    checked++;
  }
  for (const plugin of catalog.plugins) {
    const base = safePath(registry, plugin.path);
    for (const file of ["plugin.yaml", "README.md", "AGENT.md"]) {
      if (!existsSync(join(base, file))) die("Missing " + file + " for " + plugin.name);
    }
    checked++;
  }
  for (const skill of catalog.skills) {
    if (!existsSync(safePath(registry, skill.path + "/SKILL.md"))) die("Missing SKILL.md: " + skill.name);
    checked++;
  }
  console.log("Validated " + checked + " catalog entries (paths and instruction files only).");
}
function projectPath(input) {
  if (!input) die("Supply --project PATH");
  const target = resolve(input);
  if (!existsSync(join(target, "marketing.local.json"))) {
    die("Not a portable marketing project: " + target);
  }
  return target;
}
function add(args) {
  const opts = flags(args);
  if (opts.positional.length !== 1) die("Usage: add <kit> --project PATH");
  const item = [...catalog.plugins, ...catalog.skills].find(x => x.name === opts.positional[0]);
  if (!item) die("Unknown kit: " + opts.positional[0]);
  const target = projectPath(opts.project);
  const destination = safePath(target, ".marketing/kits/" + item.name);
  if (existsSync(destination)) die("Kit already staged; refusing overwrite: " + destination);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(safePath(registry, item.path), destination, { recursive: true, force: false, errorOnExist: true });
  console.log("Staged " + item.name + " at " + destination);
  console.log("REFERENCE ONLY: inspect its instructions; Graphed-hosted calls remain unported.");
  console.log("Never enable external writes or paid API calls without authorization.");
}
function doctor(args) {
  const opts = flags(args);
  if (opts.positional.length) die("Usage: doctor --project PATH");
  const target = projectPath(opts.project);
  const excluded = new Set([".marketing", ".git", ".next", ".next-dev", "node_modules", "dist", "coverage"]);
  const matches = [];
  function scan(dir) {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (excluded.has(ent.name)) continue;
      const file = join(dir, ent.name);
      if (ent.isDirectory()) scan(file);
      else if (ent.isFile() && [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".sh", ".yaml", ".yml", ".json"].includes(extname(ent.name))) {
        const data = readFileSync(file, "utf8");
        if (/GRAPHED_|@graphed-inc\/|graphed(?:\.yaml|\.com|\s+(?:deploy|tools|warehouse|sources|exec|secrets|jobs|plugins|tickets|login|dev))/i.test(data)) {
          matches.push(file.slice(target.length + 1));
        }
      }
    }
  }
  scan(target);
  if (matches.length) {
    console.error("Graphed references remain in active project code/config:\n" + matches.join("\n"));
    process.exitCode = 2;
  } else {
    console.log("No Graphed runtime references detected in active source/config.");
    console.log("This scan does not establish application compatibility or service parity.");
  }
}
function help() {
  console.log([
    "Marketing Skills: free, local registry operations",
    "  node scripts/marketing.mjs list",
    "  node scripts/marketing.mjs validate",
    "  node scripts/marketing.mjs init <slug> [--name NAME] [--dir PATH]",
    "  node scripts/marketing.mjs add <kit> --project PATH",
    "  node scripts/marketing.mjs doctor --project PATH",
  ].join("\n"));
}
try {
  const [command, ...args] = process.argv.slice(2);
  if (command === "list") list();
  else if (command === "validate") validate();
  else if (command === "init") init(args);
  else if (command === "add") add(args);
  else if (command === "doctor") doctor(args);
  else if (!command || command === "help" || command === "--help") help();
  else die("Unknown command: " + command);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
