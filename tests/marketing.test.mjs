import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const cli = resolve(fileURLToPath(new URL("../scripts/marketing.mjs", import.meta.url)));
function run(...args) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
}

test("catalog can be validated and listed without a Graphed account", () => {
  const result = run("validate");
  assert.equal(result.status, 0, result.stderr);
  const listing = run("list");
  assert.equal(listing.status, 0, listing.stderr);
  assert.match(listing.stdout, /seo/);
  assert.match(listing.stdout, /ugc-studio/);
});

test("init creates portable project, stages kits without deploying, and diagnoses legacy references", () => {
  const dir = mkdtempSync(join(tmpdir(), "marketing-test-"));
  const target = join(dir, "test-project");
  try {
    const initialized = run("init", "test-project", "--name", "Test Project", "--dir", target);
    assert.equal(initialized.status, 0, initialized.stderr);
    assert.equal(existsSync(join(target, "graphed.yaml")), false);
    assert.equal(existsSync(join(target, ".gitignore")), true);
    assert.equal(existsSync(join(target, ".dockerignore")), true);
    assert.equal(existsSync(join(target, ".env")), true);
    assert.equal(existsSync(join(target, "jobs.json")), true);
    assert.equal(existsSync(join(target, "marketing.local.json")), true);
    const pkg = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "test-project");
    assert.equal(pkg.scripts.scheduler, "node scripts/scheduler.mjs");

    assert.notEqual(run("init", "test-project", "--dir", target).status, 0);
    assert.equal(run("doctor", "--project", target).status, 0);
    const staged = run("add", "seo", "--project", target);
    assert.equal(staged.status, 0, staged.stderr);
    assert.equal(existsSync(join(target, ".marketing/kits/seo/AGENT.md")), true);
    assert.notEqual(run("add", "seo", "--project", target).status, 0);

    writeFileSync(join(target, "legacy.ts"), "const token = process.env.GRAPHED_TOKEN;");
    const doctor = run("doctor", "--project", target);
    assert.equal(doctor.status, 2);
    assert.match(doctor.stderr, /legacy.ts/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("invalid slug and invalid destination fail without writing", () => {
  const tmp = mkdtempSync(join(tmpdir(), "marketing-reject-"));
  try {
    assert.notEqual(run("init", "../escape", "--dir", join(tmp, "target")).status, 0);
    assert.equal(existsSync(join(tmp, "target")), false);
    assert.notEqual(run("add", "seo", "--project", tmp).status, 0);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
