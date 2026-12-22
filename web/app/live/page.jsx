import Frame from "./frame";

export const metadata = { title: "Live · Wearable assistant" };

export default function Live() {
  return (
    <>
      <div className="title"><h1>Live</h1><small>Sample data: one recorded day, played back</small></div>
      <Frame />
    </>
  );
}
