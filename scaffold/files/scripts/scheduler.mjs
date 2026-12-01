import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import cron from "node-cron";

// A single-instance, self-hosted scheduler. Job definitions are explicit npm
// script names, never shell commands supplied by a remote service.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(root, "jobs.json"), "utf8"));
const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts ?? {};
if (!Array.isArray(config.jobs)) throw new Error("jobs.json must contain a jobs array");

const names = new Set();
for (const job of config.jobs) {
  if (!job || typeof job.name !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(job.name)) {
    throw new Error("Invalid job name in jobs.json");
  }
  if (names.has(job.name)) throw new Error("Duplicate job name: " + job.name);
  names.add(job.name);
  if (typeof job.script !== "string" || !/^job:[a-z0-9-]+$/.test(job.script) || !scripts[job.script]) {
    throw new Error("Job " + job.name + " must reference an existing job:* npm script");
  }
  if (typeof job.cron !== "string" || !cron.validate(job.cron)) {
    throw new Error("Invalid cron expression for " + job.name);
  }
  if (typeof job.timezone !== "string") throw new Error("Missing timezone for " + job.name);
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: job.timezone });
  } catch {
    throw new Error("Invalid IANA timezone for " + job.name);
  }

  cron.schedule(job.cron, () => new Promise((done) => {
    console.log(new Date().toISOString() + " Starting " + job.name);
    const child = spawn("npm", ["run", job.script], {
      cwd: root, stdio: "inherit", env: process.env, shell: false,
    });
    let completed = false;
    const finish = (message) => {
      if (completed) return;
      completed = true;
      console.log(new Date().toISOString() + " " + job.name + ": " + message);
      done();
    };
    child.once("error", (error) => finish("failed to spawn: " + error.message));
    child.once("close", (code, signal) => finish(signal ? "signal " + signal : "exit " + code));
  }), { name: job.name, timezone: job.timezone, noOverlap: true });
  console.log("Scheduled " + job.name + " (" + job.cron + ", " + job.timezone + ")");
}
if (names.size === 0) console.log("No scheduled jobs configured.");
