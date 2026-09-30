"use client";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
const links = [
  { href: "/chat", label: "Chat" },
  { href: "/agents", label: "Agents" },
  { href: "/playground", label: "Playground" },
];
export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="flex h-12 border-b border-border px-4 gap-4 items-center justify-between">
      <Link href="/chat" className="text-sm font-semibold">
        Speed Agent
      </Link>
      <nav className="flex items-center gap-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted hover:text-foreground text-sm font-medium",
              pathname === link.href || pathname.startsWith(link.href)
                ? "bg-muted text-foreground"
                : "",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
