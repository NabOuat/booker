import { supabaseAdmin } from "@/lib/supabase/admin";
import { fetchAllRows } from "@/lib/teamAggregates";

export type TeamTotals = {
  team_id: number;
  team_name: string;
  logo_url: string | null;
  season_id: number;
  position: number | null;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
};

type TeamSeasonStatRow = {
  season_id: number;
  position: number | null;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  teams: { team_id: number; team_name: string; logo_url: string | null } | null;
  seasons: { is_current: boolean } | null;
};

/**
 * Light cross-league team totals — a single team_season_stats fetch, no
 * match-level aggregation. Safe to call from pages that need rankings
 * without paying the cost of the heavier shot/corner/card aggregation.
 *
 * A team can have a row for more than one season (e.g. once a new season's
 * stats are computed alongside the previous one) — only the most relevant
 * row per team is kept, never summed, so rankings reflect one season.
 */
export async function getAllTeamTotals(): Promise<TeamTotals[]> {
  // team_season_stats has no public RLS policy yet, so it's read
  // server-side with the admin client — never exposed to the browser.
  const rows = await fetchAllRows<TeamSeasonStatRow>((from, to) =>
    supabaseAdmin
      .from("team_season_stats")
      .select(
        "season_id, position, matches_played, wins, draws, losses, goals_for, goals_against, teams(team_id, team_name, logo_url), seasons(is_current)",
        { count: "exact" },
      )
      .range(from, to)
      .returns<TeamSeasonStatRow[]>(),
  );

  const bestRowByTeam = new Map<number, TeamSeasonStatRow>();
  for (const row of rows) {
    if (!row.teams) continue;
    const existing = bestRowByTeam.get(row.teams.team_id);
    if (!existing) {
      bestRowByTeam.set(row.teams.team_id, row);
      continue;
    }
    const existingIsCurrent = existing.seasons?.is_current ?? false;
    const rowIsCurrent = row.seasons?.is_current ?? false;
    if (rowIsCurrent && !existingIsCurrent) {
      bestRowByTeam.set(row.teams.team_id, row);
    } else if (rowIsCurrent === existingIsCurrent && row.season_id > existing.season_id) {
      bestRowByTeam.set(row.teams.team_id, row);
    }
  }

  return Array.from(bestRowByTeam.values()).map((row) => ({
    team_id: row.teams!.team_id,
    team_name: row.teams!.team_name,
    logo_url: row.teams!.logo_url,
    season_id: row.season_id,
    position: row.position,
    matches_played: row.matches_played,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    goals_for: row.goals_for,
    goals_against: row.goals_against,
  }));
}

export function perMatch(total: number, matches: number): number | null {
  return matches > 0 ? total / matches : null;
}

/** 1-based rank of `teamId` among all teams for a metric, or null if it has no value. */
export function rankOf(
  teams: TeamTotals[],
  teamId: number,
  getValue: (t: TeamTotals) => number | null,
  ascending = false,
): { rank: number; total: number } | null {
  const ranked = teams
    .map((t) => ({ team_id: t.team_id, value: getValue(t) }))
    .filter((t): t is { team_id: number; value: number } => t.value !== null)
    .sort((a, b) => (ascending ? a.value - b.value : b.value - a.value));

  const index = ranked.findIndex((t) => t.team_id === teamId);
  if (index === -1) return null;
  return { rank: index + 1, total: ranked.length };
}

/** Team counts per season_id, used to size promotion/relegation zones. */
export function teamCountsBySeason(teams: TeamTotals[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const t of teams) counts.set(t.season_id, (counts.get(t.season_id) ?? 0) + 1);
  return counts;
}

export type Zone = "top" | "relegation" | null;

/** Simple heuristic: top 3 = promotion/qualification zone, bottom 3 = relegation zone. */
export function zoneFor(position: number | null, teamsInSeason: number): Zone {
  if (position == null || teamsInSeason === 0) return null;
  if (position <= 3) return "top";
  if (position > teamsInSeason - 3) return "relegation";
  return null;
}
