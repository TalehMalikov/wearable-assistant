import content from "../../data/content.json";
import Tabs from "./tabs";

export const metadata = { title: "AI usage · Wearable assistant" };

const WHO = [["🛠️", "Claude Code", "Built most of the code, the docs and this site, with me."],
  ["🔍", "Codex", "Reviewed the code, as a second opinion from another model family."],
  ["💬", "GPT-5.5", "Answers the questions inside the app, under the rules below."]];

export default function AiUsage() {
  return (
    <div className="column">
      <div className="title"><h1>AI usage</h1></div>
      <div className="who">
        {WHO.map(([icon, name, text]) => <div className="card" key={name}><div className="icon">{icon}</div><h3>{name}</h3><p>{text}</p></div>)}
      </div>
      <Tabs prompts={content.prompts} runs={content.runs} />
    </div>
  );
}
