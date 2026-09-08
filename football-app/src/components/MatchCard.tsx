import Link from "next/link";
import TeamLogo from "@/components/TeamLogo";

type Team = { team_id: number; team_name: string; logo_url: string | null };

export type Match = {
  match_id: number;
  match_date: string;
  match_time?: string | null;
  full_time_home_goals: number | null;
  full_time_away_goals: number | null;
  half_time_home_goals: number | null;
  half_time_away_goals: number | null;
  full_time_result: string | null;
  home_team: Team;
  away_team: Team;
};

export default function MatchCard({ match }: { match: Match }) {
  return (
    <div className="flex items-center gap-3 border-b border-border-default px-3 py-2.5 last:border-0 hover:bg-background-secondary">
      <span className="w-12 shrink-0 text-xs text-text-secondary">
        {match.match_time ? match.match_time.slice(0, 5) : "—"}
      </span>

      <TeamName team={match.home_team} align="right" />

      <Link
        href={`/matches/${match.match_id}`}
        className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 font-display text-sm font-bold text-text-primary hover:bg-background hover:text-accent"
      >
        <span>{match.full_time_home_goals ?? "-"}</span>
        <span className="text-text-muted">-</span>
        <span>{match.full_time_away_goals ?? "-"}</span>
      </Link>

      <TeamName team={match.away_team} align="left" />
    </div>
  );
}

function TeamName({ team, align }: { team: Team; align: "left" | "right" }) {
  return (
    <Link
      href={`/teams/${team.team_id}`}
      className={`flex flex-1 items-center gap-2 truncate hover:text-accent ${
        align === "right" ? "flex-row-reverse justify-start text-right" : "text-left"
      }`}
    >
      <TeamLogo src={team.logo_url} alt={team.team_name} size={22} />
      <span className="truncate text-sm font-medium text-text-primary hover:text-accent">
        {team.team_name}
      </span>
    </Link>
  );
}
