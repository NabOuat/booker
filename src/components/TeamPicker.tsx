"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import TeamLogo from "@/components/TeamLogo";

type Result = {
  team_id: number;
  team_name: string;
  logo_url: string | null;
  competition_name: string | null;
};

export default function TeamPicker({
  label,
  slot,
  otherTeamId,
}: {
  label: string;
  slot: "a" | "b";
  otherTeamId: number | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (value.trim().length < 2) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      fetch(`/api/teams/search?q=${encodeURIComponent(value)}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => setResults(data.teams ?? []))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [value]);

  function select(teamId: number) {
    const params = new URLSearchParams();
    if (slot === "a") {
      params.set("a", String(teamId));
      if (otherTeamId) params.set("b", String(otherTeamId));
    } else {
      if (otherTeamId) params.set("a", String(otherTeamId));
      params.set("b", String(teamId));
    }
    router.push(`/compare?${params.toString()}`);
    setValue("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</label>
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            setValue(next);
            setOpen(true);
            if (next.trim().length < 2) setResults([]);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Rechercher une équipe..."
          className="w-full rounded-md border border-border-default bg-background py-2 pl-9 pr-3 text-sm text-text-primary focus:border-accent"
        />
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-border-default bg-background-secondary shadow-lg">
          {results.map((r) => (
            <li key={r.team_id}>
              <button
                onClick={() => select(r.team_id)}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-background"
              >
                <TeamLogo src={r.logo_url} alt={r.team_name} size={20} />
                <span className="flex-1 truncate text-text-primary">{r.team_name}</span>
                {r.competition_name && (
                  <span className="text-xs text-text-secondary">{r.competition_name}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
