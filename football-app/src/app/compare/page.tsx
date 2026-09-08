import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSeasonMatchAggregates } from "@/lib/teamAggregates";
import { perMatch } from "@/lib/leagueRankings";
import TeamPicker from "@/components/TeamPicker";
import TeamLogo from "@/components/TeamLogo";
import Card from "@/components/ui/Card";
import StatCompareBar from "@/components/StatCompareBar";

type Team = { team_id: number; team_name: string; logo_url: string | null };

type SeasonStatRow = {
  season_id: number;
  matches_played: number;
  wins: number;
  goals_for: number;
  goals_against: number;
  seasons: { is_current: boolean } | null;
};

async function getTeamSummary(teamId: number) {
  const { data: team } = await supabase
    .from("teams")
    .select("team_id, team_name, logo_url")
    .eq("team_id", teamId)
    .single<Team>();

  if (!team) return null;

  // team_season_stats has no public RLS policy yet — read server-side only.
  const { data: seasonStats } = await supabaseAdmin
    .from("team_season_stats")
    .select("season_id, matches_played, wins, goals_for, goals_against, seasons(is_current)")
    .eq("team_id", teamId)
    .order("season_id", { ascending: false })
    .returns<SeasonStatRow[]>();

  const primary = seasonStats?.find((s) => s.seasons?.is_current) ?? seasonStats?.[0] ?? null;
  const aggregates = primary ? (await getSeasonMatchAggregates(primary.season_id)).get(teamId) ?? null : null;

  return { team, primary, aggregates };
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const params = await searchParams;
  const teamAId = params.a ? Number(params.a) : null;
  const teamBId = params.b ? Number(params.b) : null;

  const [summaryA, summaryB] = await Promise.all([
    teamAId ? getTeamSummary(teamAId) : null,
    teamBId ? getTeamSummary(teamBId) : null,
  ]);

  const h2h =
    teamAId && teamBId
      ? await supabase
          .from("matches")
          .select(
            "match_id, match_date, full_time_home_goals, full_time_away_goals, home_team_id, away_team_id",
          )
          .or(
            `and(home_team_id.eq.${teamAId},away_team_id.eq.${teamBId}),and(home_team_id.eq.${teamBId},away_team_id.eq.${teamAId})`,
          )
          .order("match_date", { ascending: false })
          .limit(10)
      : null;

  const h2hMatches = h2h?.data ?? [];
  const tally = { a: 0, b: 0, draws: 0 };
  for (const m of h2hMatches) {
    const aIsHome = m.home_team_id === teamAId;
    const aGoals = aIsHome ? m.full_time_home_goals : m.full_time_away_goals;
    const bGoals = aIsHome ? m.full_time_away_goals : m.full_time_home_goals;
    if (aGoals == null || bGoals == null) continue;
    if (aGoals > bGoals) tally.a++;
    else if (bGoals > aGoals) tally.b++;
    else tally.draws++;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-10">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-text-primary">
          <ArrowLeftRight size={22} className="text-accent" />
          Comparer deux équipes
        </h1>
        <p className="text-sm text-text-secondary">
          Toutes compétitions confondues — choisis deux équipes à comparer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TeamPicker label="Équipe A" slot="a" otherTeamId={teamBId} />
        <TeamPicker label="Équipe B" slot="b" otherTeamId={teamAId} />
      </div>

      {summaryA && summaryB ? (
        <>
          <div className="flex items-center justify-around gap-4">
            <TeamHeader team={summaryA.team} />
            <span className="font-display text-lg font-bold text-text-muted">VS</span>
            <TeamHeader team={summaryB.team} />
          </div>

          <Card className="flex flex-col gap-4 hover:border-border-default">
            <CompareRow
              label="Buts marqués / match"
              a={perMatch(summaryA.primary?.goals_for ?? 0, summaryA.primary?.matches_played ?? 0)}
              b={perMatch(summaryB.primary?.goals_for ?? 0, summaryB.primary?.matches_played ?? 0)}
              format={(v) => v.toFixed(2)}
            />
            <CompareRow
              label="Buts encaissés / match"
              a={perMatch(summaryA.primary?.goals_against ?? 0, summaryA.primary?.matches_played ?? 0)}
              b={perMatch(summaryB.primary?.goals_against ?? 0, summaryB.primary?.matches_played ?? 0)}
              format={(v) => v.toFixed(2)}
            />
            <CompareRow
              label="Victoires (saison)"
              a={summaryA.primary?.wins ?? null}
              b={summaryB.primary?.wins ?? null}
              format={(v) => String(v)}
            />
            <CompareRow
              label="Tirs / match"
              a={
                summaryA.aggregates
                  ? perMatch(summaryA.aggregates.shots, summaryA.aggregates.matchesWithStats)
                  : null
              }
              b={
                summaryB.aggregates
                  ? perMatch(summaryB.aggregates.shots, summaryB.aggregates.matchesWithStats)
                  : null
              }
              format={(v) => v.toFixed(1)}
            />
            <CompareRow
              label="Tirs cadrés / match"
              a={
                summaryA.aggregates
                  ? perMatch(summaryA.aggregates.shotsOnTarget, summaryA.aggregates.matchesWithStats)
                  : null
              }
              b={
                summaryB.aggregates
                  ? perMatch(summaryB.aggregates.shotsOnTarget, summaryB.aggregates.matchesWithStats)
                  : null
              }
              format={(v) => v.toFixed(1)}
            />
            <CompareRow
              label="Clean sheets"
              a={summaryA.aggregates?.cleanSheets ?? null}
              b={summaryB.aggregates?.cleanSheets ?? null}
              format={(v) => String(v)}
            />
          </Card>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-semibold text-accent">Face-à-face</h2>
            <Card className="hover:border-border-default">
              <div className="flex items-center justify-around text-center">
                <div>
                  <p className="font-display text-2xl font-bold text-text-primary">{tally.a}</p>
                  <p className="text-xs text-text-secondary">Victoires {summaryA.team.team_name}</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-text-primary">{tally.draws}</p>
                  <p className="text-xs text-text-secondary">Nuls</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-text-primary">{tally.b}</p>
                  <p className="text-xs text-text-secondary">Victoires {summaryB.team.team_name}</p>
                </div>
              </div>
            </Card>

            {h2hMatches.length > 0 ? (
              <div className="flex flex-col gap-2">
                {h2hMatches.map((m) => {
                  const aIsHome = m.home_team_id === teamAId;
                  const homeTeam = aIsHome ? summaryA.team : summaryB.team;
                  const awayTeam = aIsHome ? summaryB.team : summaryA.team;
                  return (
                    <Link key={m.match_id} href={`/matches/${m.match_id}`}>
                      <Card className="flex items-center justify-between gap-3 py-3 hover:border-accent">
                        <span className="text-xs text-text-secondary">
                          {new Date(m.match_date).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <div className="flex flex-1 items-center justify-center gap-2 text-sm font-medium text-text-primary">
                          <TeamLogo src={homeTeam.logo_url} alt={homeTeam.team_name} size={18} />
                          {homeTeam.team_name}
                          <span className="font-display font-bold">
                            {m.full_time_home_goals} : {m.full_time_away_goals}
                          </span>
                          {awayTeam.team_name}
                          <TeamLogo src={awayTeam.logo_url} alt={awayTeam.team_name} size={18} />
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-text-secondary">
                Aucune confrontation trouvée entre ces deux équipes.
              </p>
            )}
          </section>
        </>
      ) : (
        <p className="text-sm text-text-secondary">
          Sélectionne deux équipes ci-dessus pour lancer la comparaison.
        </p>
      )}
    </div>
  );
}

function TeamHeader({ team }: { team: Team }) {
  return (
    <Link
      href={`/teams/${team.team_id}`}
      className="flex flex-1 flex-col items-center gap-2 text-center hover:text-accent"
    >
      <TeamLogo src={team.logo_url} alt={team.team_name} size={56} />
      <span className="font-medium text-text-primary hover:text-accent">{team.team_name}</span>
    </Link>
  );
}

function CompareRow({
  label,
  a,
  b,
  format,
}: {
  label: string;
  a: number | null;
  b: number | null;
  format: (v: number) => string;
}) {
  return (
    <StatCompareBar
      label={label}
      home={a}
      away={b}
      formatHome={a !== null ? format(a) : undefined}
      formatAway={b !== null ? format(b) : undefined}
    />
  );
}
