import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import content from "../../data/content.json";
import Sections from "./sections";

export const metadata = { title: "Paper · Wearable assistant" };

const REPO = "https://github.com/TalehMalikov/wearable-assistant/blob/main/";
const BYLINE = "Taleh Malikov · MPCS 57200 Generative AI · final project · 2026-12-09";

// section number: icon and short name for its tile
const TILES = { 1: ["💡", "The idea"], 2: ["📦", "The data"], 3: ["🖥️", "The backend"], 4: ["🔍", "How an answer is made"],
  5: ["🌐", "Website and running it"], 6: ["📊", "Evaluation"], 7: ["🛡️", "Responsible AI"], 8: ["🎓", "What I took from the course"],
  9: ["✨", "How AI was used"], 10: ["🙏", "Reflection and thanks"], References: ["📚", "References"] };

const local = (url) => !/^(https?:|#|mailto:)/.test(url);
const components = {
  img: ({ src, alt }) => <img src={`/content/${src}`} alt={alt} />,
  a: ({ href, children }) => <a href={local(href) ? REPO + href : href}>{children}</a>,
};
const draw = (text) => <Markdown remarkPlugins={[remarkGfm]} components={components}>{text}</Markdown>;

export default function Paper() {
  const [head, ...parts] = content.paper.split("\n## ");
  const items = parts.map((part, i) => {
    const heading = part.split("\n", 1)[0];
    const number = /^\d/.test(heading) ? heading.split(".", 1)[0] : heading;
    const [icon, name] = TILES[number] ?? ["📄", heading];
    return { label: `${icon} ${/^\d/.test(number) ? `${number}. ` : ""}${name}`,
      body: <>{i === 0 && draw(head.replace(BYLINE, ""))}{draw(`## ${part}`)}</> };
  });
  return (
    <div className="column">
      <div className="title"><h1>Paper</h1><small>Taleh Malikov · MPCS 57200 Generative AI · 2026-12-09</small></div>
      <Sections items={items} />
      <a className="button" href="/content/PAPER.md" download>Download the whole paper</a>
    </div>
  );
}
