import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCompetitions, pickDefaultSeason } from "@/lib/competitions";
import { fetchAllRows } from "@/lib/teamAggregates";
import { zoneFor, type Zone } from "@/lib/leagueRankings";
import TeamCard from "@/components/TeamCard";
import CompetitionSeasonSelect from "@/components/CompetitionSeasonSelect";
import SearchInput from "@/components/SearchInput";

const DEFAULT_COMPETITION_ID = 1; // Premier League

type TeamRow = {
  team_id: number;
  team_name: string;
  logo_url: string | null;
  competitionName?: string;
  zone?: Zone;
};

type GlobalRow = {
  season_id: number;
  teams: { team_id: number; team_name: string; logo_url: string | null } | null;
};

export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ competition?: string; season?: string; q?: string }>;
}) {
  const params = await searchParams;
  const competitions = await getCompetitions();

  const competitionId = Number(params.competition) || DEFAULT_COMPETITION_ID;
  const competition =
    competitions.find((c) => c.competition_id === competitionId) ?? competitions[0];
  const seasonId = Number(params.season) || pickDefaultSeason(competition)?.season_id;
  const query = (params.q ?? "").trim().toLowerCase();
  const isGlobalSearch = query.length > 0;

  // team_season_stats has no public RLS policy yet, so it's read
  // server-side with the admin client — never exposed to the browser.
  let teams: TeamRow[] = [];
  let error: string | null = null;

  if (isGlobalSearch) {
    const seasonToCompetition = new Map<number, string>();
    for (const c of competitions) {
      for (const s of c.seasons) seasonToCompetition.set(s.season_id, c.competition_name);
    }

    const rows = await fetchAllRows<GlobalRow>((from, to) =>
      supabaseAdmin
        .from("team_season_stats")
        .select("season_id, teams(team_id, team_name, logo_url)")
        .range(from, to)
        .returns<GlobalRow[]>(),
    );

    const byTeam = new Map<number, TeamRow>();
    for (const row of rows) {
      if (!row.teams) continue;
      if (!row.teams.team_name.toLowerCase().includes(query)) continue;
      if (byTeam.has(row.teams.team_id)) continue;
      byTeam.set(row.teams.team_id, {
        team_id: row.teams.team_id,
        team_name: row.teams.team_name,
        logo_url: row.teams.logo_url,
        competitionName: seasonToCompetition.get(row.season_id),
      });
    }
    teams = Array.from(byTeam.values()).sort((a, b) => a.team_name.localeCompare(b.team_name));
  } else if (seasonId) {
    type SeasonQueryRow = {
      position: number | null;
      teams: { team_id: number; team_name: string; logo_url: string | null } | null;
    };

    const { data: rows, error: fetchError } = await supabaseAdmin
      .from("team_season_stats")
      .select("position, teams(team_id, team_name, logo_url)")
      .eq("season_id", seasonId)
      .returns<SeasonQueryRow[]>();

    error = fetchError?.message ?? null;
    const teamsInSeason = rows?.length ?? 0;
    teams = (rows ?? [])
      .filter((row) => row.teams)
      .map((row) => ({
        team_id: row.teams!.team_id,
        team_name: row.teams!.team_name,
        logo_url: row.teams!.logo_url,
        zone: zoneFor(row.position, teamsInSeason),
      }))
      .sort((a, b) => a.team_name.localeCompare(b.team_name));
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">
            Équipes
          </h1>
          <p className="text-sm text-text-secondary">
            {teams.length} équipes
            {isGlobalSearch && " — toutes compétitions confondues"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            basePath="/teams"
            extraParams={{ competition: competitionId, season: seasonId }}
            defaultValue={params.q ?? ""}
            placeholder="Rechercher une équipe (toutes ligues)..."
          />
          {!isGlobalSearch && (
            <CompetitionSeasonSelect
              competitions={competitions}
              competitionId={competition?.competition_id ?? DEFAULT_COMPETITION_ID}
              seasonId={seasonId ?? 0}
              basePath="/teams"
            />
          )}
        </div>
      </div>

      {error && (
        <p className="text-sm text-error">
          Erreur de chargement des équipes: {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {teams.map((team) => (
          <Link key={team.team_id} href={`/teams/${team.team_id}`}>
            <TeamCard
              teamName={team.team_name}
              logoUrl={team.logo_url}
              competitionName={team.competitionName}
              zone={team.zone}
            />
          </Link>
        ))}
        {teams.length === 0 && (
          <p className="col-span-full text-sm text-text-secondary">
            Aucune équipe ne correspond à &quot;{params.q}&quot;.
          </p>
        )}
      </div>
    </div>
  );
}
