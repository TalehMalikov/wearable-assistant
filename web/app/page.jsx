import Link from "next/link";
import { Fragment } from "react";

const STEPS = [["⌚", "Wearable"], ["📱", "Phone"], ["🖥️", "Backend"], ["🗄️", "Database"], ["💬", "Assistant"]];

export default function Home() {
  return (
    <>
      <div className="hero">
        <h1>Ask about your day,<br /><span>see where the answer came from</span></h1>
        <p>A wearable hears your conversations. This turns them into text you can ask about.</p>
      </div>
      <div className="actions">
        <Link className="button primary" href="/live">▶ Watch it live</Link>
        <Link className="button" href="/ask">💬 Ask the assistant</Link>
      </div>
      <div className="flow">
        {STEPS.map(([icon, title], i) => (
          <Fragment key={title}>
            {i > 0 && <div className="arrow">→</div>}
            <div className="step"><div className="icon">{icon}</div><h3>{title}</h3></div>
          </Fragment>
        ))}
      </div>
    </>
  );
}
