import { NextResponse } from "next/server";
import { getAllTeamTotals } from "@/lib/leagueRankings";
import { getCompetitions } from "@/lib/competitions";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
  if (query.length < 2) return NextResponse.json({ teams: [] });

  const [teams, competitions] = await Promise.all([getAllTeamTotals(), getCompetitions()]);

  const seasonToCompetition = new Map<number, string>();
  for (const c of competitions) {
    for (const s of c.seasons) seasonToCompetition.set(s.season_id, c.competition_name);
  }

  const seen = new Set<number>();
  const results = teams
    .filter((t) => t.team_name.toLowerCase().includes(query))
    .filter((t) => (seen.has(t.team_id) ? false : (seen.add(t.team_id), true)))
    .slice(0, 8)
    .map((t) => ({
      team_id: t.team_id,
      team_name: t.team_name,
      logo_url: t.logo_url,
      competition_name: seasonToCompetition.get(t.season_id) ?? null,
    }));

  return NextResponse.json({ teams: results });
}
