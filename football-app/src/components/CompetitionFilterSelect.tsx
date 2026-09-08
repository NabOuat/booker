"use client";

import { useRouter } from "next/navigation";
import type { Competition } from "@/lib/competitions";

export default function CompetitionFilterSelect({
  competitions,
  competitionId,
}: {
  competitions: Competition[];
  competitionId: number | null;
}) {
  const router = useRouter();

  return (
    <select
      value={competitionId ?? "all"}
      onChange={(e) => {
        const value = e.target.value;
        router.push(value === "all" ? "/stats" : `/stats?competition=${value}`);
      }}
      className="rounded-md border border-border-default bg-background px-3 py-2 text-sm font-medium text-text-primary focus:border-accent"
    >
      <option value="all">Toutes compétitions</option>
      {competitions.map((c) => (
        <option key={c.competition_id} value={c.competition_id}>
          {c.country_name} — {c.competition_name}
        </option>
      ))}
    </select>
  );
}
