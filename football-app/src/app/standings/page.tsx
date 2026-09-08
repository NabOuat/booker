import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCompetitions, pickDefaultSeason } from "@/lib/competitions";
import StandingsTable, { type StandingRow } from "@/components/StandingsTable";
import CompetitionSeasonSelect from "@/components/CompetitionSeasonSelect";

const DEFAULT_COMPETITION_ID = 1; // Premier League

export default async function StandingsPage({
  searchParams,
}: {
  searchParams: Promise<{ competition?: string; season?: string }>;
}) {
  const params = await searchParams;
  const competitions = await getCompetitions();

  const competitionId = Number(params.competition) || DEFAULT_COMPETITION_ID;
  const competition =
    competitions.find((c) => c.competition_id === competitionId) ?? competitions[0];
  const seasonId = Number(params.season) || pickDefaultSeason(competition)?.season_id;

  // team_season_stats has no public RLS policy yet, so this is read
  // server-side with the admin client — never exposed to the browser.
  type StandingsQueryRow = {
    matches_played: number;
    wins: number;
    draws: number;
    losses: number;
    goals_for: number;
    goals_against: number;
    goal_difference: number;
    points: number;
    teams: { team_id: number; team_name: string; logo_url: string | null } | null;
  };

  const { data: rows, error } = seasonId
    ? await supabaseAdmin
        .from("team_season_stats")
        .select(
          "matches_played, wins, draws, losses, goals_for, goals_against, goal_difference, points, teams(team_id, team_name, logo_url)",
        )
        .eq("season_id", seasonId)
        .order("points", { ascending: false })
        .order("goal_difference", { ascending: false })
        .returns<StandingsQueryRow[]>()
    : { data: null, error: null };

  const standings: StandingRow[] = (rows ?? [])
    .filter((row) => row.teams)
    .map((row) => ({
      team_id: row.teams!.team_id,
      team_name: row.teams!.team_name,
      logo_url: row.teams!.logo_url,
      matches_played: row.matches_played,
      wins: row.wins,
      draws: row.draws,
      losses: row.losses,
      goals_for: row.goals_for,
      goals_against: row.goals_against,
      goal_difference: row.goal_difference,
      points: row.points,
    }));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">
            Classement
          </h1>
          <p className="text-sm text-text-secondary">
            {competition?.country_name} — {competition?.competition_name}
          </p>
        </div>
        <CompetitionSeasonSelect
          competitions={competitions}
          competitionId={competition?.competition_id ?? DEFAULT_COMPETITION_ID}
          seasonId={seasonId ?? 0}
          basePath="/standings"
        />
      </div>

      {error && (
        <p className="text-sm text-error">
          Erreur de chargement du classement: {error.message}
        </p>
      )}

      <StandingsTable rows={standings} />
    </div>
  );
}
