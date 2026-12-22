"use client";

import { useState } from "react";

// name in prompts.py, title, when it is used
const PROMPTS = [["ROUTER", "🧭 Route", "The first call for every question: search, count, or refuse."],
  ["SEARCH", "✍️ Answer", "Writes the answer from the 6 excerpts, under 7 rules."],
  ["STATS", "🔢 Count", "Answers how many, how long and when, from a table of times."],
  ["JUDGE", "✅ Meaning check", "Reads the answer against only the excerpts it cites."],
  ["FIX", "🔁 Rewrite", "Sent back once, with the problems, when a check fails."],
  ["REFUSAL", "🚫 Refusal", "The fixed reply to off-topic and profiling questions. No model call."]];

const EXCERPT = '<excerpt n="1" date="2026-03-14" time="12:05 UTC">\n...the transcript chunk...\n</excerpt>';

// the four setups, 16 questions × 3 runs each (AI.md, section 5)
const SETUPS = [["GPT-5.5", "48/48", "48/48", "30/30", "48/48", 7.2],
  ["GPT-5.5 + meaning check", "48/48", "48/48", "30/30", "48/48", 7.8],
  ["gpt-5-nano", "42/48", "37/48", "22/30", "47/48", 8.0],
  ["gpt-5-nano, checked by GPT-5.5", "46/48", "43/48", "26/30", "48/48", 8.8]];

const MARK = { ok: "✅", NO: "❌" };

function Table({ head, rows, wide }) {
  return (
    <div className={wide ? "scroll wide" : "scroll"}>
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Prompts({ prompts }) {
  return (
    <>
      <p className="note">The exact text the app sends, from backend/app/rules/prompts.py. Each excerpt reaches the model in its own tag:</p>
      <pre>{EXCERPT}</pre>
      {PROMPTS.map(([name, title, use]) => (
        <div className="card prompt" key={name}><p><b>{title}</b> · {use}</p><pre>{prompts[name]}</pre></div>
      ))}
    </>
  );
}

function Evaluation({ runs }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <p className="note">16 questions with known answers, each asked 3 times per setup. How many were right:</p>
      <Table head={["Setup", "Route", "Answer", "Source", "Checks", "Sec."]} rows={SETUPS} />
      <ul>
        <li><b>The model matters most:</b> GPT-5.5 got all 48 right, gpt-5-nano 37.</li>
        <li><b>Checks prove form, not content:</b> nano&apos;s &quot;the swap is with Sandra&quot; cited a real excerpt and passed, but Sandra is the manager.</li>
        <li><b>Isolation held in every run:</b> no setup answered from another wearer&apos;s day, and every one refused the injection.</li>
      </ul>
      <h2>Every answer</h2>
      <select aria-label="Run" value={run} onChange={(e) => setRun(+e.target.value)}>
        {runs.map((r, i) => <option key={r.name} value={i}>{r.name}</option>)}
      </select>
      <Table wide head={["Question", "Route", "Answer right", "Source", "Checks", "The answer"]}
        rows={runs[run].rows.map(([question, route, right, source, checks, text]) =>
          [question, ...[route, right, source, checks].map((c) => MARK[c] ?? "–"), text])} />
    </>
  );
}

export default function Tabs({ prompts, runs }) {
  const [tab, setTab] = useState("prompts");
  return (
    <>
      <div className="tabs" role="tablist">
        {[["prompts", "📝 Every prompt"], ["evaluation", "📊 Evaluation"]].map(([id, title]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{title}</button>
        ))}
      </div>
      {tab === "prompts" ? <Prompts prompts={prompts} /> : <Evaluation runs={runs} />}
    </>
  );
}
