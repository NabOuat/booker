"use client";

import { useRouter } from "next/navigation";
import type { Competition } from "@/lib/competitions";

export default function CompetitionSeasonSelect({
  competitions,
  competitionId,
  seasonId,
  basePath,
}: {
  competitions: Competition[];
  competitionId: number;
  seasonId: number;
  basePath: string;
}) {
  const router = useRouter();
  const current = competitions.find((c) => c.competition_id === competitionId);

  function goTo(nextCompetitionId: number, nextSeasonId: number) {
    router.push(`${basePath}?competition=${nextCompetitionId}&season=${nextSeasonId}`);
  }

  function handleCompetitionChange(nextId: number) {
    const next = competitions.find((c) => c.competition_id === nextId);
    const nextSeason = next?.seasons.find((s) => s.is_current) ?? next?.seasons[0];
    if (next && nextSeason) goTo(next.competition_id, nextSeason.season_id);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <select
        value={competitionId}
        onChange={(e) => handleCompetitionChange(Number(e.target.value))}
        className="rounded-md border border-border-default bg-background px-3 py-2 text-sm font-medium text-text-primary focus:border-accent"
      >
        {competitions.map((c) => (
          <option key={c.competition_id} value={c.competition_id}>
            {c.country_name} — {c.competition_name}
          </option>
        ))}
      </select>

      <select
        value={seasonId}
        onChange={(e) => goTo(competitionId, Number(e.target.value))}
        className="rounded-md border border-border-default bg-background px-3 py-2 text-sm font-medium text-text-primary focus:border-accent"
      >
        {current?.seasons.map((s) => (
          <option key={s.season_id} value={s.season_id}>
            {s.season_name}
          </option>
        ))}
      </select>
    </div>
  );
}
