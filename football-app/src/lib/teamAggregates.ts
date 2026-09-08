import { supabase } from "@/lib/supabase/client";

export type TeamMatchAggregate = {
  matchesWithStats: number;
  shots: number;
  shotsOnTarget: number;
  corners: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  failedToScore: number;
};

const PAGE_SIZE = 1000; // PostgREST caps any single request at 1000 rows.

/**
 * Fetches every row of a query, paging past PostgREST's 1000-row cap.
 * The first page reports the total count, so remaining pages fire in
 * parallel instead of round-tripping one page at a time.
 */
export async function fetchAllRows<T>(
  buildQuery: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; count?: number | null }>,
): Promise<T[]> {
  const first = await buildQuery(0, PAGE_SIZE - 1);
  const rows: T[] = [...(first.data ?? [])];

  if (typeof first.count === "number") {
    const remainingPages = Math.max(0, Math.ceil((first.count - PAGE_SIZE) / PAGE_SIZE));
    if (remainingPages > 0) {
      const pages = await Promise.all(
        Array.from({ length: remainingPages }, (_, i) => {
          const from = PAGE_SIZE * (i + 1);
          return buildQuery(from, from + PAGE_SIZE - 1);
        }),
      );
      for (const page of pages) rows.push(...(page.data ?? []));
    }
    return rows;
  }

  // No count available — fall back to sequential paging.
  let from = PAGE_SIZE;
  let lastPageSize = first.data?.length ?? 0;
  while (lastPageSize === PAGE_SIZE) {
    const { data } = await buildQuery(from, from + PAGE_SIZE - 1);
    lastPageSize = data?.length ?? 0;
    if (lastPageSize === 0) break;
    rows.push(...data!);
    from += PAGE_SIZE;
  }
  return rows;
}

type MatchStatRow = {
  match_id: number;
  home_shots: number | null;
  away_shots: number | null;
  home_shots_on_target: number | null;
  away_shots_on_target: number | null;
  home_corners: number | null;
  away_corners: number | null;
  home_fouls: number | null;
  away_fouls: number | null;
  home_yellow_cards: number | null;
  away_yellow_cards: number | null;
  home_red_cards: number | null;
  away_red_cards: number | null;
  matches: { home_team_id: number; away_team_id: number } | null;
};

type MatchRow = {
  home_team_id: number;
  away_team_id: number;
  full_time_home_goals: number | null;
  full_time_away_goals: number | null;
};

/** Aggregates match_statistics per team across one or more seasons. */
export async function getMatchAggregates(
  seasonIds: number[],
): Promise<Map<number, TeamMatchAggregate>> {
  const map = new Map<number, TeamMatchAggregate>();
  if (seasonIds.length === 0) return map;

  function bucket(teamId: number) {
    let entry = map.get(teamId);
    if (!entry) {
      entry = {
        matchesWithStats: 0,
        shots: 0,
        shotsOnTarget: 0,
        corners: 0,
        fouls: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheets: 0,
        failedToScore: 0,
      };
      map.set(teamId, entry);
    }
    return entry;
  }

  // These two fetches are independent — run them in parallel.
  const [matches, stats] = await Promise.all([
    // Clean sheets need every match (not just those with a match_statistics row).
    fetchAllRows<MatchRow>((from, to) =>
      supabase
        .from("matches")
        .select("home_team_id, away_team_id, full_time_home_goals, full_time_away_goals", {
          count: "exact",
        })
        .in("season_id", seasonIds)
        .range(from, to)
        .returns<MatchRow[]>(),
    ),
    // Filtering on the embedded `matches` relation avoids sending a huge
    // match_id IN-list — PostgREST caps request size regardless.
    fetchAllRows<MatchStatRow>((from, to) =>
      supabase
        .from("match_statistics")
        .select(
          `home_shots, away_shots, home_shots_on_target, away_shots_on_target,
           home_corners, away_corners, home_fouls, away_fouls,
           home_yellow_cards, away_yellow_cards, home_red_cards, away_red_cards,
           matches!inner(home_team_id, away_team_id)`,
          { count: "exact" },
        )
        .in("matches.season_id", seasonIds)
        .range(from, to)
        .returns<MatchStatRow[]>(),
    ),
  ]);

  for (const m of matches) {
    if (m.full_time_away_goals === 0) bucket(m.home_team_id).cleanSheets++;
    if (m.full_time_home_goals === 0) bucket(m.away_team_id).cleanSheets++;
    if (m.full_time_home_goals === 0) bucket(m.home_team_id).failedToScore++;
    if (m.full_time_away_goals === 0) bucket(m.away_team_id).failedToScore++;
  }

  for (const s of stats) {
    if (!s.matches) continue;
    const home = bucket(s.matches.home_team_id);
    home.matchesWithStats++;
    home.shots += s.home_shots ?? 0;
    home.shotsOnTarget += s.home_shots_on_target ?? 0;
    home.corners += s.home_corners ?? 0;
    home.fouls += s.home_fouls ?? 0;
    home.yellowCards += s.home_yellow_cards ?? 0;
    home.redCards += s.home_red_cards ?? 0;

    const away = bucket(s.matches.away_team_id);
    away.matchesWithStats++;
    away.shots += s.away_shots ?? 0;
    away.shotsOnTarget += s.away_shots_on_target ?? 0;
    away.corners += s.away_corners ?? 0;
    away.fouls += s.away_fouls ?? 0;
    away.yellowCards += s.away_yellow_cards ?? 0;
    away.redCards += s.away_red_cards ?? 0;
  }

  return map;
}

export async function getSeasonMatchAggregates(
  seasonId: number,
): Promise<Map<number, TeamMatchAggregate>> {
  return getMatchAggregates([seasonId]);
}
