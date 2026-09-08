import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSeasonMatchAggregates } from "@/lib/teamAggregates";
import { getAllTeamTotals, perMatch, rankOf } from "@/lib/leagueRankings";
import TeamLogo from "@/components/TeamLogo";
import Card from "@/components/ui/Card";

type SeasonStatRow = {
  season_id: number;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  points: number;
  position: number | null;
  home_matches: number | null;
  home_wins: number | null;
  home_draws: number | null;
  home_losses: number | null;
  away_matches: number | null;
  away_wins: number | null;
  away_draws: number | null;
  away_losses: number | null;
  seasons: {
    season_name: string;
    is_current: boolean;
    competitions: { competition_name: string } | null;
  } | null;
};

type RecentMatch = {
  match_id: number;
  match_date: string;
  full_time_home_goals: number | null;
  full_time_away_goals: number | null;
  home_team: { team_id: number; team_name: string; logo_url: string | null };
  away_team: { team_id: number; team_name: string; logo_url: string | null };
};

export default async function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const teamId = Number(id);

  const { data: team } = await supabase
    .from("teams")
    .select("team_id, team_name, logo_url")
    .eq("team_id", teamId)
    .single();

  if (!team) notFound();

  // team_season_stats has no public RLS policy yet, so it's read
  // server-side with the admin client — never exposed to the browser.
  const { data: seasonStats } = await supabaseAdmin
    .from("team_season_stats")
    .select(
      `season_id, matches_played, wins, draws, losses, goals_for, goals_against, points, position,
       home_matches, home_wins, home_draws, home_losses,
       away_matches, away_wins, away_draws, away_losses,
       seasons(season_name, is_current, competitions(competition_name))`,
    )
    .eq("team_id", teamId)
    .order("season_id", { ascending: false })
    .returns<SeasonStatRow[]>();

  const primarySeason =
    seasonStats?.find((s) => s.seasons?.is_current) ?? seasonStats?.[0];

  const [matchAggregate, allTeamTotals] = await Promise.all([
    primarySeason ? getSeasonMatchAggregates(primarySeason.season_id) : null,
    getAllTeamTotals(),
  ]);
  const agg = matchAggregate?.get(teamId) ?? null;
  const advancedStats =
    agg && agg.matchesWithStats > 0
      ? {
          matchesWithStats: agg.matchesWithStats,
          avgShots: agg.shots / agg.matchesWithStats,
          avgShotsOnTarget: agg.shotsOnTarget / agg.matchesWithStats,
          avgCorners: agg.corners / agg.matchesWithStats,
          avgFouls: agg.fouls / agg.matchesWithStats,
          avgYellowCards: agg.yellowCards / agg.matchesWithStats,
          avgRedCards: agg.redCards / agg.matchesWithStats,
          cleanSheets: agg.cleanSheets,
          failedToScore: agg.failedToScore,
        }
      : null;

  const attackRank = rankOf(allTeamTotals, teamId, (t) => perMatch(t.goals_for, t.matches_played));
  const defenseRank = rankOf(
    allTeamTotals,
    teamId,
    (t) => perMatch(t.goals_against, t.matches_played),
    true,
  );

  const { data: recentMatches } = await supabase
    .from("matches")
    .select(
      `match_id, match_date, full_time_home_goals, full_time_away_goals,
       home_team:home_team_id(team_id, team_name, logo_url),
       away_team:away_team_id(team_id, team_name, logo_url)`,
    )
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
    .order("match_date", { ascending: false })
    .limit(10)
    .returns<RecentMatch[]>();

  const recentForm = (recentMatches ?? [])
    .slice(0, 5)
    .map((match) => {
      const isHome = match.home_team.team_id === teamId;
      const ownGoals = isHome ? match.full_time_home_goals : match.full_time_away_goals;
      const oppGoals = isHome ? match.full_time_away_goals : match.full_time_home_goals;
      if (ownGoals == null || oppGoals == null) return null;
      return ownGoals > oppGoals ? "W" : ownGoals < oppGoals ? "L" : "D";
    })
    .filter((r): r is "W" | "L" | "D" => r !== null)
    .reverse();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-10">
      <div className="flex items-center gap-4">
        <TeamLogo src={team.logo_url} alt={team.team_name} size={64} />
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">
            {team.team_name}
          </h1>
          {primarySeason?.position && (
            <p className="text-sm text-text-secondary">
              {primarySeason.position}
              {primarySeason.position === 1 ? "er" : "e"} —{" "}
              {primarySeason.seasons?.competitions?.competition_name}{" "}
              {primarySeason.seasons?.season_name}
            </p>
          )}
        </div>
      </div>

      {recentForm.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary">Forme récente :</span>
          {recentForm.map((r, i) => (
            <span
              key={i}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${
                r === "W" ? "bg-success" : r === "L" ? "bg-error" : "bg-warning"
              }`}
            >
              {r}
            </span>
          ))}
        </div>
      )}

      {(attackRank && attackRank.rank <= 20) || (defenseRank && defenseRank.rank <= 20) ? (
        <div className="flex flex-wrap gap-2">
          {attackRank && attackRank.rank <= 20 && (
            <RankBadge
              icon={Trophy}
              label={`${attackRank.rank}e meilleure attaque (toutes ligues, /${attackRank.total})`}
            />
          )}
          {defenseRank && defenseRank.rank <= 20 && (
            <RankBadge
              icon={ShieldCheck}
              label={`${defenseRank.rank}e meilleure défense (toutes ligues, /${defenseRank.total})`}
            />
          )}
        </div>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold text-accent">
          Statistiques par saison
        </h2>
        {!seasonStats || seasonStats.length === 0 ? (
          <p className="text-sm text-text-secondary">
            Aucune statistique disponible pour cette équipe.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border-default">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border-default bg-background-secondary text-text-secondary">
                  {[
                    "Compétition",
                    "Saison",
                    "J",
                    "G",
                    "N",
                    "P",
                    "BP",
                    "BC",
                    "Buts/match",
                    "Encaissés/match",
                    "Pts",
                  ].map((h) => (
                    <th key={h} className="px-3 py-2.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {seasonStats.map((row) => (
                  <tr
                    key={row.season_id}
                    className="border-b border-border-default last:border-0"
                  >
                    <td className="px-3 py-2.5 text-text-primary">
                      {row.seasons?.competitions?.competition_name ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {row.seasons?.season_name ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.matches_played}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.wins}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.draws}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.losses}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.goals_for}</td>
                    <td className="px-3 py-2.5 text-text-secondary">{row.goals_against}</td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {row.matches_played
                        ? (row.goals_for / row.matches_played).toFixed(2)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {row.matches_played
                        ? (row.goals_against / row.matches_played).toFixed(2)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 font-display font-bold text-accent">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold text-accent">
          Statistiques avancées
          {primarySeason?.seasons?.season_name && (
            <span className="ml-2 font-sans text-sm font-normal text-text-secondary">
              ({primarySeason.seasons.season_name})
            </span>
          )}
        </h2>
        {advancedStats ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Tirs / match" value={advancedStats.avgShots.toFixed(1)} />
            <StatTile
              label="Tirs cadrés / match"
              value={advancedStats.avgShotsOnTarget.toFixed(1)}
            />
            <StatTile label="Corners / match" value={advancedStats.avgCorners.toFixed(1)} />
            <StatTile label="Fautes / match" value={advancedStats.avgFouls.toFixed(1)} />
            <StatTile
              label="Cartons jaunes / match"
              value={advancedStats.avgYellowCards.toFixed(1)}
            />
            <StatTile label="Cartons rouges / match" value={advancedStats.avgRedCards.toFixed(2)} />
            <StatTile label="Clean sheets" value={String(advancedStats.cleanSheets)} />
            <StatTile label="Matches sans marquer" value={String(advancedStats.failedToScore)} />
          </div>
        ) : (
          <p className="text-sm text-text-secondary">
            Aucune statistique détaillée disponible pour cette saison.
          </p>
        )}
      </section>

      {primarySeason?.home_matches != null && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold text-accent">
            Domicile / Extérieur
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <HomeAwayCard
              label="Domicile"
              matches={primarySeason.home_matches}
              wins={primarySeason.home_wins ?? 0}
              draws={primarySeason.home_draws ?? 0}
              losses={primarySeason.home_losses ?? 0}
            />
            <HomeAwayCard
              label="Extérieur"
              matches={primarySeason.away_matches ?? 0}
              wins={primarySeason.away_wins ?? 0}
              draws={primarySeason.away_draws ?? 0}
              losses={primarySeason.away_losses ?? 0}
            />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold text-accent">
          Derniers matches
        </h2>
        <div className="flex flex-col gap-2">
          {recentMatches?.map((match) => {
            const isHome = match.home_team.team_id === teamId;
            const opponent = isHome ? match.away_team : match.home_team;
            const ownGoals = isHome
              ? match.full_time_home_goals
              : match.full_time_away_goals;
            const oppGoals = isHome
              ? match.full_time_away_goals
              : match.full_time_home_goals;
            const outcome =
              ownGoals == null || oppGoals == null
                ? null
                : ownGoals > oppGoals
                  ? "success"
                  : ownGoals < oppGoals
                    ? "error"
                    : "warning";

            return (
              <Card
                key={match.match_id}
                className="flex items-center justify-between gap-3 py-3 hover:border-border-default"
              >
                <div className="flex items-center gap-3 text-sm text-text-secondary">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      outcome === "success"
                        ? "bg-success"
                        : outcome === "error"
                          ? "bg-error"
                          : "bg-warning"
                    }`}
                  />
                  {new Date(match.match_date).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                  <span>{isHome ? "vs" : "@"}</span>
                  <Link
                    href={`/teams/${opponent.team_id}`}
                    className="flex items-center gap-1.5 font-medium text-text-primary hover:text-accent"
                  >
                    <TeamLogo src={opponent.logo_url} alt={opponent.team_name} size={20} />
                    {opponent.team_name}
                  </Link>
                </div>
                <Link
                  href={`/matches/${match.match_id}`}
                  className="rounded-md px-2 py-1 font-display font-bold text-text-primary hover:bg-background-secondary hover:text-accent"
                >
                  {ownGoals ?? "-"} : {oppGoals ?? "-"}
                </Link>
              </Card>
            );
          })}
          {(!recentMatches || recentMatches.length === 0) && (
            <p className="text-sm text-text-secondary">Aucun match récent trouvé.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="flex flex-col gap-1 hover:border-border-default">
      <p className="font-display text-xl font-bold text-text-primary">{value}</p>
      <p className="text-xs text-text-secondary">{label}</p>
    </Card>
  );
}

function HomeAwayCard({
  label,
  matches,
  wins,
  draws,
  losses,
}: {
  label: string;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
}) {
  return (
    <Card className="flex items-center justify-between hover:border-border-default">
      <div>
        <p className="font-medium text-text-primary">{label}</p>
        <p className="text-xs text-text-secondary">{matches} matches</p>
      </div>
      <div className="flex gap-4 text-center">
        <div>
          <p className="font-display font-bold text-success">{wins}</p>
          <p className="text-xs text-text-secondary">G</p>
        </div>
        <div>
          <p className="font-display font-bold text-warning">{draws}</p>
          <p className="text-xs text-text-secondary">N</p>
        </div>
        <div>
          <p className="font-display font-bold text-error">{losses}</p>
          <p className="text-xs text-text-secondary">P</p>
        </div>
      </div>
    </Card>
  );
}

function RankBadge({
  icon: Icon,
  label,
}: {
  icon: typeof Trophy;
  label: string;
}) {
  return (
    <span className="flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
      <Icon size={14} strokeWidth={2} />
      {label}
    </span>
  );
}
