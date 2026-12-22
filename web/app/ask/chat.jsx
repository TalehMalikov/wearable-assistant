"use client";

import { useState } from "react";

const PEOPLE = { 1: "Nurse", 2: "Bike courier", 3: "Gardener" };

// how the answer was made, one line per step
function Steps({ item }) {
  const excerpts = item.sources.filter((s) => !s.table);
  const wearer = `the ${PEOPLE[item.device_id].toLowerCase()}`;
  if (item.route === "other")
    return <p>🧭 <b>Route</b> · GPT-5.5 judged it off topic or about tracking a person, so it was refused before any search. Nothing else was sent.</p>;
  const stats = item.route === "stats";
  return (
    <>
      <p>🧭 <b>Route</b> · GPT-5.5, low effort: <b>{item.route}</b> {stats ? "(counts and times)" : "(needs what was said)"}</p>
      {stats
        ? <p>📋 <b>Data</b> · a table of the conversations&apos; start and end times, not the transcripts</p>
        : <p>🔍 <b>Search</b> · BGE, then pgvector: the {excerpts.length} closest excerpts of {wearer} only (closest distance {Math.min(...excerpts.map((s) => s.distance))})</p>}
      <p>✍️ <b>Answer</b> · GPT-5.5, medium effort, told to use only {stats ? "that table" : "those excerpts and cite them"}</p>
      <p>✅ <b>Checks</b> · {stats ? "every number is in the table" : excerpts.some((s) => s.cited)
        ? "citations exist, quotes are word for word; a second call read the cited excerpts and agreed"
        : "“not found” is always an allowed answer"}</p>
      <p>🛡️ <b>Privacy</b> · contact details removed before display</p>
    </>
  );
}

function Answer({ item }) {
  const cited = item.sources.filter((s) => s.cited && !s.table);
  const others = item.sources.filter((s) => !s.cited);
  const table = item.sources.find((s) => s.table);
  return (
    <div className="turn">
      <p className="question"><span>🙂</span>{item.question}</p>
      <div className="answer">
        <span>💬</span>
        <div>
          <p>{item.answer}</p>
          <small>✓ Checked before it was shown</small>
          {table && <details><summary>The conversations table it used</summary><pre>{table.table}</pre></details>}
          {cited.map((s) => (
            <details key={s.n}><summary>[{s.n}] {s.day} {s.time} UTC</summary><p>{s.text}</p></details>
          ))}
          <details>
            <summary>How this answer was made</summary>
            <Steps item={item} />
            {others.length > 0 && <p><b>The {others.length} excerpts it was given but did not cite</b></p>}
            {others.map((s) => <p key={s.n}>[{s.n}] {s.day} {s.time} UTC · distance {s.distance}<br /><small>{s.text}</small></p>)}
          </details>
        </div>
      </div>
    </div>
  );
}

export default function Chat({ answers }) {
  const [wearer, setWearer] = useState(1);
  const [chats, setChats] = useState({ 1: [], 2: [], 3: [] });      // each wearer keeps its own chat
  const chat = chats[wearer];
  const ask = (item) => setChats({ ...chats, [wearer]: [...chat.filter((c) => c !== item), item] });
  return (
    <>
      <div className="segments" role="group" aria-label="Wearer">
        {Object.entries(PEOPLE).map(([id, name]) => (
          <button key={id} aria-pressed={wearer === +id} onClick={() => setWearer(+id)}>{name}</button>
        ))}
      </div>
      <div className="samples">
        {answers.filter((a) => a.device_id === wearer).map((a) => (
          <button key={a.label} title={a.question} onClick={() => ask(a)}>{a.label}</button>
        ))}
      </div>
      <p className="note">Pick a question. These are GPT-5.5&apos;s real answers, saved from the evaluation; the live assistant runs from the code on GitHub.</p>
      <div aria-live="polite">{chat.map((item) => <Answer key={item.label} item={item} />)}</div>
      {chat.length > 0 && <button className="clear" onClick={() => setChats({ ...chats, [wearer]: [] })}>Clear chat</button>}
    </>
  );
}
