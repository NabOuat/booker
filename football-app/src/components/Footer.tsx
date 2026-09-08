import { Trophy } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border-default bg-background-secondary">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6 text-center text-xs text-text-secondary sm:flex-row sm:justify-between">
        <span className="flex items-center gap-1.5 font-medium text-text-primary">
          <Trophy size={14} className="text-accent" />
          Football Data App
        </span>
        <span>Données football-data.co.uk · Logos hébergés sur Supabase Storage</span>
      </div>
    </footer>
  );
}
