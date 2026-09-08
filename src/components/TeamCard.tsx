import Card from "@/components/ui/Card";
import TeamLogo from "@/components/TeamLogo";
import type { Zone } from "@/lib/leagueRankings";

export default function TeamCard({
  teamName,
  logoUrl,
  competitionName,
  zone,
}: {
  teamName: string;
  logoUrl: string | null;
  competitionName?: string;
  zone?: Zone;
}) {
  return (
    <Card className="relative flex flex-col items-center gap-3 py-6 text-center hover:border-border-default">
      {zone && (
        <span
          className={`absolute right-3 top-3 h-2.5 w-2.5 rounded-full ${
            zone === "top" ? "bg-success" : "bg-error"
          }`}
          title={zone === "top" ? "Zone haute" : "Zone de relégation"}
        />
      )}
      <TeamLogo src={logoUrl} alt={teamName} size={56} />
      <div>
        <p className="font-medium text-text-primary">{teamName}</p>
        {competitionName && (
          <p className="text-xs text-text-secondary">{competitionName}</p>
        )}
      </div>
    </Card>
  );
}
