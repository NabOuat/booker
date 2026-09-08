import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import TeamLogo from "@/components/TeamLogo";
import Card from "@/components/ui/Card";
import StatCompareBar from "@/components/StatCompareBar";

type MatchDetail = {
  match_id: number;
  match_date: string;
  match_time: string | null;
  season_id: number;
  referee_id: number | null;
  full_time_home_goals: number | null;
  full_time_away_goals: number | null;
  half_time_home_goals: number | null;
  half_time_away_goals: number | null;
  full_time_result: string | null;
  home_team: { team_id: number; team_name: string; logo_url: string | null };
  away_team: { team_id: number; team_name: string; logo_url: string | null };
};

type H2HMatch = {
  match_id: number;
  match_date: string;
  full_time_home_goals: number | null;
  full_time_away_goals: number | null;
  home_team_id: number;
  away_team_id: number;
};

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const matchId = Number(id);

  const { data: match } = await supabase
    .from("matches")
    .select(
      `match_id, match_date, match_time, season_id, referee_id,
       full_time_home_goals, full_time_away_goals,
       half_time_home_goals, half_time_away_goals, full_time_result,
       home_team:home_team_id(team_id, team_name, logo_url),
       away_team:away_team_id(team_id, team_name, logo_url)`,
    )
    .eq("match_id", matchId)
    .single()
    .returns<MatchDetail>();

  if (!match) notFound();

  const [{ data: stats }, { data: odds }, { data: aggOdds }, refereeResult] =
    await Promise.all([
      supabase.from("match_statistics").select("*").eq("match_id", matchId).maybeSingle(),
      supabase
        .from("betting_odds")
        .select("*")
        .eq("match_id", matchId)
        .limit(1)
        .maybeSingle(),
      // aggregated_odds has no public RLS policy yet — read server-side only.
      supabaseAdmin.from("aggregated_odds").select("*").eq("match_id", matchId).maybeSingle(),
      match.referee_id
        ? supabaseAdmin
            .from("referees")
            .select("referee_name")
            .eq("referee_id", match.referee_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const { data: h2h } = await supabase
    .from("matches")
    .select("match_id, match_date, full_time_home_goals, full_time_away_goals, home_team_id, away_team_id")
    .or(
      `and(home_team_id.eq.${match.home_team.team_id},away_team_id.eq.${match.away_team.team_id}),and(home_team_id.eq.${match.away_team.team_id},away_team_id.eq.${match.home_team.team_id})`,
    )
    .neq("match_id", matchId)
    .order("match_date", { ascending: false })
    .limit(5)
    .returns<H2HMatch[]>();

  const referee = refereeResult.data;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <Card className="flex flex-col items-center gap-4 py-8 hover:border-border-default">
        <p className="text-sm text-text-secondary">
          {new Date(match.match_date).toLocaleDateString("fr-FR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          {match.match_time && ` — ${match.match_time.slice(0, 5)}`}
        </p>

        <div className="flex w-full items-center justify-around gap-4">
          <TeamHeader team={match.home_team} />
          <div className="flex flex-col items-center gap-1">
            <div className="font-display text-3xl font-bold text-text-primary">
              {match.full_time_home_goals ?? "-"} : {match.full_time_away_goals ?? "-"}
            </div>
            <p className="text-xs text-text-secondary">
              Mi-temps {match.half_time_home_goals ?? "-"} : {match.half_time_away_goals ?? "-"}
            </p>
          </div>
          <TeamHeader team={match.away_team} />
        </div>

        {referee?.referee_name && (
          <p className="text-xs text-text-secondary">Arbitre : {referee.referee_name}</p>
        )}
      </Card>

      {stats && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-semibold text-accent">Statistiques</h2>
          <Card className="flex flex-col gap-4 hover:border-border-default">
            <StatCompareBar label="Tirs" home={stats.home_shots} away={stats.away_shots} />
            <StatCompareBar
              label="Tirs cadrés"
              home={stats.home_shots_on_target}
              away={stats.away_shots_on_target}
            />
            <StatCompareBar label="Corners" home={stats.home_corners} away={stats.away_corners} />
            <StatCompareBar label="Fautes" home={stats.home_fouls} away={stats.away_fouls} />
            <StatCompareBar
              label="Cartons jaunes"
              home={stats.home_yellow_cards}
              away={stats.away_yellow_cards}
            />
            <StatCompareBar
              label="Cartons rouges"
              home={stats.home_red_cards}
              away={stats.away_red_cards}
            />
          </Card>
        </section>
      )}

      {(odds || aggOdds) && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-semibold text-accent">Cotes</h2>
          <Card className="hover:border-border-default">
            <div className="grid grid-cols-3 divide-x divide-border-default text-center">
              <OddsTile label="1" value={odds?.home_win} />
              <OddsTile label="X" value={odds?.draw} />
              <OddsTile label="2" value={odds?.away_win} />
            </div>
            {aggOdds && (
              <p className="mt-3 border-t border-border-default pt-3 text-xs text-text-secondary">
                Moyenne marché ({aggOdds.bookmakers_count} bookmakers) — 1:{" "}
                {aggOdds.avg_home_win} · X: {aggOdds.avg_draw} · 2: {aggOdds.avg_away_win}
              </p>
            )}
          </Card>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-semibold text-accent">Face-à-face</h2>
        {!h2h || h2h.length === 0 ? (
          <p className="text-sm text-text-secondary">
            Aucune confrontation précédente trouvée entre ces deux équipes.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {h2h.map((m) => {
              const isSameOrientation = m.home_team_id === match.home_team.team_id;
              const home = isSameOrientation ? match.home_team : match.away_team;
              const away = isSameOrientation ? match.away_team : match.home_team;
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
                      <TeamLogo src={home.logo_url} alt={home.team_name} size={18} />
                      {home.team_name}
                      <span className="font-display font-bold">
                        {m.full_time_home_goals} : {m.full_time_away_goals}
                      </span>
                      {away.team_name}
                      <TeamLogo src={away.logo_url} alt={away.team_name} size={18} />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function TeamHeader({
  team,
}: {
  team: { team_id: number; team_name: string; logo_url: string | null };
}) {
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

function OddsTile({ label, value }: { label: string; value: number | null | undefined }) {
  return (
    <div className="flex flex-col items-center gap-1 py-2">
      <span className="text-xs font-semibold text-text-secondary">{label}</span>
      <span className="font-display text-lg font-bold text-text-primary">
        {value ?? "—"}
      </span>
    </div>
  );
}
