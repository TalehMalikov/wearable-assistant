"use client";

import { useEffect, useRef } from "react";

// The live view, always as tall as what is inside it, so only the page scrolls and a finger never gets stuck.
export default function Frame() {
  const ref = useRef(null);
  useEffect(() => {
    const frame = ref.current;
    let watcher, width = 0, tallest = 0;
    const fit = () => {
      const app = frame.contentDocument?.getElementById("app");
      if (!app) return;
      if (frame.clientWidth !== width) { width = frame.clientWidth; tallest = 0; }   // turned or resized: measure again
      tallest = Math.max(tallest, Math.ceil(app.getBoundingClientRect().height) + 4);  // never shrinks, so the page doesn't jump
      frame.style.height = `${tallest}px`;
    };
    const start = () => {
      watcher?.disconnect();
      const app = frame.contentDocument?.getElementById("app");
      if (!app) return;
      watcher = new ResizeObserver(fit);
      watcher.observe(app);
      fit();
    };
    start();
    frame.addEventListener("load", start);
    return () => { watcher?.disconnect(); frame.removeEventListener("load", start); };
  }, []);
  return <iframe ref={ref} className="live" src="/content/live.html" title="The sample day, played back" scrolling="no" />;
}
