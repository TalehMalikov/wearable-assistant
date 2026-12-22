import answers from "../../data/answers.json";
import Chat from "./chat";

export const metadata = { title: "Ask · Wearable assistant" };

export default function Ask() {
  return (
    <div className="column">
      <div className="title"><h1>Ask</h1></div>
      <p className="notice">🛡️ Recordings include people who never agreed to be recorded, so answers use only this wearer&apos;s conversations.</p>
      <Chat answers={answers} />
    </div>
  );
}
