"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy, TrendingUp, Users, BarChart3, ArrowLeftRight } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

const NAV_LINKS = [
  { href: "/teams", label: "Équipes", icon: Users },
  { href: "/stats", label: "Stats", icon: TrendingUp },
  { href: "/standings", label: "Classement", icon: BarChart3 },
  { href: "/compare", label: "Comparer", icon: ArrowLeftRight },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border-default bg-background-secondary/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-lg font-semibold text-accent"
        >
          <Trophy size={22} strokeWidth={2.25} />
          Football Data
        </Link>

        <ul className="flex items-center gap-1 md:gap-2">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-background text-accent"
                      : "text-text-secondary hover:bg-background hover:text-accent"
                  }`}
                >
                  <Icon size={16} strokeWidth={2} />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <ThemeToggle />
      </nav>
    </header>
  );
}
