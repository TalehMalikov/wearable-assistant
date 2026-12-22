"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/", "🏠", "Home"], ["/live", "📡", "Live"], ["/ask", "💬", "Ask"], ["/ai-usage", "✨", "AI usage"], ["/paper", "📄", "Paper"]];

export default function Menu() {
  const path = usePathname();
  return (
    <nav className="menu">
      {PAGES.map(([href, icon, title]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><span>{icon}</span>{title}</Link>
      ))}
    </nav>
  );
}
