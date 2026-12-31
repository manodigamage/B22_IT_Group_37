#!/usr/bin/env node
/**
 * pre-push (called from .husky/pre-push)
 *   1. refuses pushes that update refs/heads/main (override for the repo owner: ALLOW_MAIN=1)
 *   2. runs `npm run check`. Style problems are only counted, so unfinished work can still be pushed
 *
 * Git feeds one line per ref on stdin: <local ref> <local sha> <remote ref> <remote sha>
 * For testing, pass the lines as the first argument instead of stdin.
 */
const fs = require("fs");
const { spawnSync } = require("child_process");

let input = process.argv[2];
if (input === undefined) {
  try {
    input = fs.readFileSync(0, "utf8");
  } catch (e) {
    input = "";
  }
}

const targetsMain = input
  .split(/\r?\n/)
  .filter(Boolean)
  .some((line) => line.trim().split(/\s+/)[2] === "refs/heads/main");

if (targetsMain && process.env.ALLOW_MAIN !== "1") {
  console.error("\n✖ Push to your own branch and open a PR. The owner merges into main.\n");
  process.exit(1);
}

console.log("pre-push: running npm run check ...");
const result = spawnSync("npm run check -- --style=warn", { stdio: "inherit", shell: true });
if (result.status !== 0) {
  console.error("\n✖ Push cancelled: npm run check failed (see above). Fix it and push again.\n");
  process.exit(1);
}
