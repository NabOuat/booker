import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getCompetitions, pickDefaultSeason } from "@/lib/competitions";
import MatchCard, { type Match } from "@/components/MatchCard";
import CompetitionSeasonSelect from "@/components/CompetitionSeasonSelect";

const DEFAULT_COMPETITION_ID = 1; // Premier League
const PAGE_SIZE = 20;

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ competition?: string; season?: string; page?: string }>;
}) {
  const params = await searchParams;
  const competitions = await getCompetitions();

  const competitionId = Number(params.competition) || DEFAULT_COMPETITION_ID;
  const competition =
    competitions.find((c) => c.competition_id === competitionId) ?? competitions[0];
  const seasonId = Number(params.season) || pickDefaultSeason(competition)?.season_id;
  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: matches, error, count } = seasonId
    ? await supabase
        .from("matches")
        .select(
          `match_id, match_date, match_time, full_time_home_goals, full_time_away_goals,
           half_time_home_goals, half_time_away_goals, full_time_result,
           home_team:home_team_id(team_id, team_name, logo_url),
           away_team:away_team_id(team_id, team_name, logo_url)`,
          { count: "exact" },
        )
        .eq("season_id", seasonId)
        .order("match_date", { ascending: false })
        .order("match_time", { ascending: false })
        .range(from, to)
        .returns<Match[]>()
    : { data: null, error: null, count: 0 };

  const groups = groupByDate(matches ?? []);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const query = (p: number) => `/matches?competition=${competition?.competition_id ?? DEFAULT_COMPETITION_ID}&season=${seasonId}&page=${p}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">
            Matches
          </h1>
          <p className="text-sm text-text-secondary">
            {count ?? 0} matches — page {page}/{totalPages}
          </p>
        </div>
        <CompetitionSeasonSelect
          competitions={competitions}
          competitionId={competition?.competition_id ?? DEFAULT_COMPETITION_ID}
          seasonId={seasonId ?? 0}
          basePath="/matches"
        />
      </div>

      {error && (
        <p className="text-sm text-error">
          Erreur de chargement des matches: {error.message}
        </p>
      )}

      <div className="flex flex-col gap-5">
        {groups.map(([date, dateMatches]) => (
          <div key={date} className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {new Date(date).toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <div className="overflow-hidden rounded-lg border border-border-default bg-background-secondary">
              {dateMatches.map((match) => (
                <MatchCard key={match.match_id} match={match} />
              ))}
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <p className="text-sm text-text-secondary">
            Aucun match trouvé pour cette saison.
          </p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <PageLink href={query(page - 1)} disabled={page <= 1}>
            <ChevronLeft size={16} /> Précédent
          </PageLink>
          <span className="text-sm text-text-secondary">
            {page} / {totalPages}
          </span>
          <PageLink href={query(page + 1)} disabled={page >= totalPages}>
            Suivant <ChevronRight size={16} />
          </PageLink>
        </div>
      )}
    </div>
  );
}

function groupByDate(matches: Match[]): [string, Match[]][] {
  const map = new Map<string, Match[]>();
  for (const match of matches) {
    const list = map.get(match.match_date) ?? [];
    list.push(match);
    map.set(match.match_date, list);
  }
  return Array.from(map.entries());
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span className="flex items-center gap-1 rounded-md border border-border-default px-3 py-1.5 text-sm text-text-muted opacity-50">
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className="flex items-center gap-1 rounded-md border border-border-default px-3 py-1.5 text-sm text-text-primary hover:border-accent hover:text-accent"
    >
      {children}
    </Link>
  );
}
