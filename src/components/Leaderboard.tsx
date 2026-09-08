"use client";

import { useState } from "react";
import Link from "next/link";
import { Maximize2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import TeamLogo from "@/components/TeamLogo";

export type LeaderboardEntry = {
  team_id: number;
  team_name: string;
  logo_url: string | null;
  value: string;
};

export default function Leaderboard({
  title,
  entries,
  allEntries,
}: {
  title: string;
  entries: LeaderboardEntry[];
  allEntries?: LeaderboardEntry[];
}) {
  const [open, setOpen] = useState(false);
  const full = allEntries ?? entries;

  return (
    <>
      <Card
        onClick={() => setOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setOpen(true)}
        className="flex cursor-pointer flex-col gap-3 hover:border-accent"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          <Maximize2 size={14} className="text-text-muted" />
        </div>
        <LeaderboardList entries={entries} />
        {full.length > entries.length && (
          <p className="text-xs font-medium text-accent">
            Voir le classement complet ({full.length})
          </p>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <LeaderboardList entries={full} />
      </Modal>
    </>
  );
}

function LeaderboardList({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {entries.map((entry, index) => (
        <li key={entry.team_id}>
          <Link
            href={`/teams/${entry.team_id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2.5 rounded-md px-1.5 py-1 hover:bg-background"
          >
            <span className="w-6 text-xs font-semibold text-text-secondary">
              {index + 1}
            </span>
            <TeamLogo src={entry.logo_url} alt={entry.team_name} size={20} />
            <span className="flex-1 truncate text-sm font-medium text-text-primary">
              {entry.team_name}
            </span>
            <span className="font-display text-sm font-bold text-accent">
              {entry.value}
            </span>
          </Link>
        </li>
      ))}
      {entries.length === 0 && (
        <p className="text-xs text-text-secondary">Pas de données disponibles.</p>
      )}
    </ol>
  );
}
