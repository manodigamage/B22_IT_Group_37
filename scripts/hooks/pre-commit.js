#!/usr/bin/env node
/**
 * pre-commit (called from .husky/pre-commit)
 *   a. refuses staged build/IDE/secret files (node_modules, reports, screenshots, videos, .idea, cypress.env.json)
 *   b. refuses staged changes to shared files unless ALLOW_SHARED=1 (or while finishing a merge)
 *
 * For testing, pass file paths as arguments instead of reading the git index:
 *   node scripts/hooks/pre-commit.js cypress/support/commands.js
 */
const { execFileSync, spawnSync } = require("child_process");

const FORBIDDEN_DIRS = ["node_modules", "reports", "cypress/screenshots", "cypress/videos", ".idea"];
const FORBIDDEN_FILES = ["cypress.env.json"];

// A trailing "/" means "everything under this folder".
const SHARED = [
  "cypress/support/step_definitions/common/",
  "cypress/support/pages/shared/",
  "cypress/support/commands.js",
  "cypress/support/context.js",
  "cypress/support/test_data.js",
  "cypress/support/cleanup.js",
  "cypress.config.js",
  "package.json",
  "package-lock.json",
  "scripts/",
  ".husky/",
];

function git(args) {
  const out = execFileSync("git", args, { encoding: "utf8" });
  return out.split("\0").filter(Boolean);
}

const override = process.argv.slice(2);
// Added/Copied/Modified/Renamed files (deleting a forbidden file is fine and must stay possible).
const added = override.length ? override : git(["diff", "--cached", "--name-only", "-z", "--no-renames", "--diff-filter=ACMR"]);
// Every kind of change, deletions included.
const changed = override.length ? override : git(["diff", "--cached", "--name-only", "-z", "--no-renames"]);

// While a merge is being finished, the shared changes come from the other branch, not from you.
const isMerge = !override.length && spawnSync("git", ["rev-parse", "--quiet", "--verify", "MERGE_HEAD"]).status === 0;

const norm = (p) => p.replace(/\\/g, "/");

const isInDir = (file, dir) => {
  const f = norm(file);
  return f.startsWith(`${dir}/`) || f.includes(`/${dir}/`);
};

const forbidden = added.filter(
  (f) =>
    FORBIDDEN_DIRS.some((d) => isInDir(f, d)) || FORBIDDEN_FILES.includes(norm(f).split("/").pop())
);

const shared = changed.filter((f) =>
  SHARED.some((s) => (s.endsWith("/") ? norm(f).startsWith(s) : norm(f) === s))
);

let blocked = false;

if (forbidden.length) {
  blocked = true;
  console.error("\n✖ These files must not be committed (build output, IDE settings or local secrets):");
  forbidden.forEach((f) => console.error(`    ${f}`));
  console.error("  Unstage them (they should be covered by .gitignore).\n");
}

if (shared.length && !isMerge && process.env.ALLOW_SHARED !== "1") {
  blocked = true;
  console.error("\n✖ Shared file changed. Ask the group first. Override: set ALLOW_SHARED=1");
  shared.forEach((f) => console.error(`    ${f}`));
  console.error("");
}

process.exit(blocked ? 1 : 0);
