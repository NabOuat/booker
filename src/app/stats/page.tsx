import { getAllTeamTotals, perMatch, type TeamTotals } from "@/lib/leagueRankings";
import { getMatchAggregates } from "@/lib/teamAggregates";
import { getCompetitions } from "@/lib/competitions";
import Leaderboard, { type LeaderboardEntry } from "@/components/Leaderboard";
import CompetitionFilterSelect from "@/components/CompetitionFilterSelect";

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ competition?: string }>;
}) {
  const params = await searchParams;
  const competitionId = params.competition ? Number(params.competition) : null;

  const [allTeams, competitions] = await Promise.all([getAllTeamTotals(), getCompetitions()]);

  const selectedCompetition = competitionId
    ? competitions.find((c) => c.competition_id === competitionId)
    : null;
  const allowedSeasonIds = selectedCompetition
    ? new Set(selectedCompetition.seasons.map((s) => s.season_id))
    : null;

  const teams = allowedSeasonIds
    ? allTeams.filter((t) => allowedSeasonIds.has(t.season_id))
    : allTeams;

  const seasonIds = [...new Set(teams.map((t) => t.season_id))];
  const matchAggregates = await getMatchAggregates(seasonIds);

  function board(
    getValue: (team: TeamTotals) => number | null,
    format: (v: number) => string,
    ascending = false,
  ): { top5: LeaderboardEntry[]; all: LeaderboardEntry[] } {
    const sorted = teams
      .map((team) => ({ team, value: getValue(team) }))
      .filter((t): t is { team: TeamTotals; value: number } => t.value !== null)
      .sort((a, b) => (ascending ? a.value - b.value : b.value - a.value))
      .map(({ team, value }) => ({
        team_id: team.team_id,
        team_name: team.team_name,
        logo_url: team.logo_url,
        value: format(value),
      }));
    return { top5: sorted.slice(0, 5), all: sorted };
  }

  const goalsForBoard = board(
    (t) => perMatch(t.goals_for, t.matches_played),
    (v) => v.toFixed(2),
  );
  const goalsAgainstBoard = board(
    (t) => perMatch(t.goals_against, t.matches_played),
    (v) => v.toFixed(2),
    true,
  );
  const winsBoard = board(
    (t) => t.wins,
    (v) => String(v),
  );

  const shotsBoard = board(
    (t) => {
      const agg = matchAggregates.get(t.team_id);
      return agg ? perMatch(agg.shots, agg.matchesWithStats) : null;
    },
    (v) => v.toFixed(1),
  );
  const shotsOnTargetBoard = board(
    (t) => {
      const agg = matchAggregates.get(t.team_id);
      return agg ? perMatch(agg.shotsOnTarget, agg.matchesWithStats) : null;
    },
    (v) => v.toFixed(1),
  );
  const cornersBoard = board(
    (t) => {
      const agg = matchAggregates.get(t.team_id);
      return agg ? perMatch(agg.corners, agg.matchesWithStats) : null;
    },
    (v) => v.toFixed(1),
  );
  const cardsBoard = board(
    (t) => {
      const agg = matchAggregates.get(t.team_id);
      return agg ? perMatch(agg.yellowCards + agg.redCards, agg.matchesWithStats) : null;
    },
    (v) => v.toFixed(1),
  );
  const cleanSheetsBoard = board(
    (t) => matchAggregates.get(t.team_id)?.cleanSheets ?? null,
    (v) => String(v),
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">Stats</h1>
          <p className="text-sm text-text-secondary">
            {selectedCompetition
              ? `${selectedCompetition.country_name} — ${selectedCompetition.competition_name}`
              : "Toutes compétitions confondues"}{" "}
            — {teams.length} équipes
          </p>
        </div>
        <CompetitionFilterSelect competitions={competitions} competitionId={competitionId} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Leaderboard
          title="Buts marqués / match"
          entries={goalsForBoard.top5}
          allEntries={goalsForBoard.all}
        />
        <Leaderboard
          title="Meilleure défense (buts encaissés / match)"
          entries={goalsAgainstBoard.top5}
          allEntries={goalsAgainstBoard.all}
        />
        <Leaderboard title="Victoires" entries={winsBoard.top5} allEntries={winsBoard.all} />
        <Leaderboard title="Tirs / match" entries={shotsBoard.top5} allEntries={shotsBoard.all} />
        <Leaderboard
          title="Tirs cadrés / match"
          entries={shotsOnTargetBoard.top5}
          allEntries={shotsOnTargetBoard.all}
        />
        <Leaderboard
          title="Corners / match"
          entries={cornersBoard.top5}
          allEntries={cornersBoard.all}
        />
        <Leaderboard title="Cartons / match" entries={cardsBoard.top5} allEntries={cardsBoard.all} />
        <Leaderboard
          title="Clean sheets"
          entries={cleanSheetsBoard.top5}
          allEntries={cleanSheetsBoard.all}
        />
      </div>
    </div>
  );
}
