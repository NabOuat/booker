import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type Season = {
  season_id: number;
  season_name: string;
  start_year: number;
  is_current: boolean;
};

export type Competition = {
  competition_id: number;
  competition_name: string;
  country_name: string;
  seasons: Season[];
};

export async function getCompetitions(): Promise<Competition[]> {
  const [{ data: competitions }, { data: countries }, { data: seasons }, { data: statRows }] =
    await Promise.all([
      supabaseAdmin
        .from("competitions")
        .select("competition_id, competition_name, country_id, tier"),
      supabaseAdmin.from("countries").select("country_id, country_name"),
      supabaseAdmin
        .from("seasons")
        .select("season_id, season_name, start_year, is_current, competition_id")
        .order("start_year", { ascending: false }),
      // Only offer seasons that actually have standings data computed.
      supabaseAdmin.from("team_season_stats").select("season_id"),
    ]);

  const countryNameById = new Map(
    (countries ?? []).map((c) => [c.country_id, c.country_name]),
  );
  const seasonsWithStats = new Set((statRows ?? []).map((r) => r.season_id));

  return (competitions ?? [])
    .map((c) => ({
      competition_id: c.competition_id,
      competition_name: c.competition_name,
      country_name: countryNameById.get(c.country_id) ?? "",
      tier: c.tier,
      seasons: (seasons ?? [])
        .filter(
          (s) => s.competition_id === c.competition_id && seasonsWithStats.has(s.season_id),
        )
        .map((s) => ({
          season_id: s.season_id,
          season_name: s.season_name,
          start_year: s.start_year,
          is_current: s.is_current,
        })),
    }))
    .filter((c) => c.seasons.length > 0)
    .sort((a, b) => a.tier - b.tier || a.competition_name.localeCompare(b.competition_name));
}

export function pickDefaultSeason(competition: Competition | undefined) {
  if (!competition) return undefined;
  return (
    competition.seasons.find((s) => s.is_current) ?? competition.seasons[0]
  );
}
