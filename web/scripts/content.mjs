// content.mjs
//
// Gathers what the site shows from the rest of the repository before each build, so nothing
// is kept twice: the paper and its images, the prompts, the evaluation runs, the live replay.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(WEB, "..");
const PUBLIC = join(WEB, "public", "content");
const PROMPTS = ["ROUTER", "SEARCH", "STATS", "JUDGE", "FIX"];
const RUNS = [
  ["GPT-5.5", "results-A-gpt-5.5-string-checks.md"],
  ["GPT-5.5 + meaning check", "results-B-gpt-5.5-meaning-check.md"],
  ["gpt-5-nano", "results-C-gpt-5-nano-string-checks.md"],
  ["gpt-5-nano, checked by GPT-5.5", "results-D-gpt-5-nano-judged-by-gpt-5.5.md"],
  ["First run, before the redaction fix", "results-gpt-5.5-before-fix.md"],
  ["Meaning check v1 (refused right answers), GPT-5.5", "results-judge-v1-gpt-5.5.md"],
  ["Meaning check v1, gpt-5-nano", "results-judge-v1-gpt-5-nano.md"],
];

const read = (...path) => readFileSync(join(REPO, ...path), "utf-8").replaceAll("\r\n", "\n");

// a pattern that must be there: a changed source file stops the build instead of an empty page
function find(text, pattern, what) {
  const match = text.match(pattern);
  if (!match) throw new Error(`content.mjs: ${what} not found`);
  return match[1];
}

// the prompts, from the file the assistant itself uses
function loadPrompts() {
  const source = read("backend", "app", "rules", "prompts.py");
  const prompts = Object.fromEntries(PROMPTS.map((name) => [name,
    find(source, new RegExp(`^${name} = f?"""([\\s\\S]*?)"""`, "m"), name).replaceAll("{NOT_FOUND}", "NOT_FOUND").trim()]));
  const refusal = find(source, /^REFUSAL = \(([\s\S]*?)\)$/m, "REFUSAL");
  prompts.REFUSAL = [...refusal.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join("");
  return prompts;
}

// one run's per-question table as rows
function loadRun(file) {
  const rows = read("eval", file).split("\n")
    .map((line) => line.trim().replace(/^\||\|$/g, "").split("|"))
    .filter((cells) => cells.length >= 4 && cells[2].includes("route:"))
    .map((cells) => {
      const checks = Object.fromEntries(cells[2].trim().split(/\s+/).map((part) => part.split(":")));
      return [cells[0].trim(), checks.route, checks.answer, checks.source, checks.verified, cells.slice(3).join("|").trim()];
    });
  if (!rows.length) throw new Error(`content.mjs: no answers in ${file}`);
  return rows;
}

// the paper's images and the whole paper, for download
mkdirSync(PUBLIC, { recursive: true });
const paper = read("PAPER.md");
for (const [, path] of paper.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
  mkdirSync(dirname(join(PUBLIC, path)), { recursive: true });
  copyFileSync(join(REPO, path), join(PUBLIC, path));
}
writeFileSync(join(PUBLIC, "PAPER.md"), paper);

// the live view: simulation.html with the day's data filled in
const simulation = read("frontend", "simulation.html");
find(simulation, /(\/\*REPLAY\*\/null)/, "the replay's place");
writeFileSync(join(PUBLIC, "live.html"), simulation.replace("/*REPLAY*/null", () => read("frontend", "replay.json").trim()));

writeFileSync(join(WEB, "data", "content.json"), JSON.stringify({
  paper, prompts: loadPrompts(), runs: RUNS.map(([name, file]) => ({ name, rows: loadRun(file) })) }));
console.log("content ready");
