"use client";

import { useState } from "react";

export default function Sections({ items }) {
  const [current, setCurrent] = useState(0);
  const back = items[current - 1], next = items[current + 1];
  const open = (i) => { setCurrent(i); window.scrollTo(0, 0); };
  return (
    <>
      <div className="tiles">
        {items.map((item, i) => (
          <button key={item.label} className={i === current ? "primary" : ""} aria-pressed={i === current} onClick={() => setCurrent(i)}>{item.label}</button>
        ))}
      </div>
      <hr />
      <article>{items[current].body}</article>
      <hr />
      <div className="turnpage">
        {back ? <button onClick={() => open(current - 1)}>← {back.label}</button> : <span />}
        {next ? <button onClick={() => open(current + 1)}>{next.label} →</button> : <span />}
      </div>
    </>
  );
}
