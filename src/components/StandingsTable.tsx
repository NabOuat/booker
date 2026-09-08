import Link from "next/link";
import TeamLogo from "@/components/TeamLogo";
import { zoneFor } from "@/lib/leagueRankings";

export type StandingRow = {
  team_id: number;
  team_name: string;
  logo_url: string | null;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
};

const HEADERS = ["#", "Équipe", "J", "G", "N", "P", "BP", "BC", "Diff", "Pts"];

const ZONE_BORDER = {
  top: "border-l-success",
  relegation: "border-l-error",
};

export default function StandingsTable({ rows }: { rows: StandingRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border-default">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border-default bg-background-secondary text-text-secondary">
            {HEADERS.map((header) => (
              <th key={header} className="px-3 py-2.5 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const zone = zoneFor(index + 1, rows.length);
            return (
              <tr
                key={row.team_id}
                className={`border-b border-l-4 border-border-default last:border-b-0 hover:bg-background-secondary ${
                  zone ? ZONE_BORDER[zone] : "border-l-transparent"
                }`}
              >
                <td className="px-3 py-2.5 text-text-secondary">{index + 1}</td>
                <td className="px-3 py-2.5">
                  <Link
                    href={`/teams/${row.team_id}`}
                    className="flex items-center gap-2 hover:text-accent"
                  >
                    <TeamLogo src={row.logo_url} alt={row.team_name} size={20} />
                    <span className="font-medium text-text-primary hover:text-accent">
                      {row.team_name}
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-2.5 text-text-secondary">{row.matches_played}</td>
                <td className="px-3 py-2.5 text-text-secondary">{row.wins}</td>
                <td className="px-3 py-2.5 text-text-secondary">{row.draws}</td>
                <td className="px-3 py-2.5 text-text-secondary">{row.losses}</td>
                <td className="px-3 py-2.5 text-text-secondary">{row.goals_for}</td>
                <td className="px-3 py-2.5 text-text-secondary">{row.goals_against}</td>
                <td
                  className={`px-3 py-2.5 font-medium ${
                    row.goal_difference > 0
                      ? "text-success"
                      : row.goal_difference < 0
                        ? "text-error"
                        : "text-text-secondary"
                  }`}
                >
                  {row.goal_difference > 0 ? "+" : ""}
                  {row.goal_difference}
                </td>
                <td className="px-3 py-2.5 font-display font-bold text-accent">
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex flex-wrap gap-4 border-t border-border-default bg-background-secondary px-3 py-2 text-xs text-text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-success" /> Zone haute (Top 3)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-error" /> Zone de relégation
        </span>
      </div>
    </div>
  );
}
