import { TrendingUp, Users, BarChart3, ListChecks, Trophy } from "lucide-react";
import ButtonLink from "@/components/ui/Button";
import StatCard from "@/components/StatCard";
import { supabase } from "@/lib/supabase/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function getStats() {
  const [{ count: matches }, { count: teams }, { count: seasons }] =
    await Promise.all([
      supabase.from("matches").select("*", { count: "exact", head: true }),
      supabase.from("teams").select("*", { count: "exact", head: true }),
      // seasons has no public RLS policy — read server-side with the admin client
      supabaseAdmin.from("seasons").select("*", { count: "exact", head: true }),
    ]);

  return { matches: matches ?? 0, teams: teams ?? 0, seasons: seasons ?? 0 };
}

export default async function Home() {
  const stats = await getStats();

  const STATS = [
    { icon: ListChecks, value: stats.matches.toLocaleString("fr-FR"), label: "Matches" },
    { icon: Users, value: stats.teams.toLocaleString("fr-FR"), label: "Équipes" },
    { icon: Trophy, value: stats.seasons.toLocaleString("fr-FR"), label: "Saisons" },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center gap-12 px-6 py-20 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="font-display text-4xl font-bold text-text-primary">
          Football Data App
        </h1>
        <p className="max-w-lg text-lg text-text-secondary">
          Transformer les données football en intelligence.
        </p>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
        {STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <ButtonLink href="/teams" icon={<Users size={18} />}>
          Voir les Équipes
        </ButtonLink>
        <ButtonLink
          href="/stats"
          variant="secondary"
          icon={<TrendingUp size={18} />}
        >
          Stats
        </ButtonLink>
        <ButtonLink
          href="/standings"
          variant="secondary"
          icon={<BarChart3 size={18} />}
        >
          Classement
        </ButtonLink>
      </div>
    </div>
  );
}
