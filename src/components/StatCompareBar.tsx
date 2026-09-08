export default function StatCompareBar({
  label,
  home,
  away,
  formatHome,
  formatAway,
}: {
  label: string;
  home: number | null;
  away: number | null;
  formatHome?: string;
  formatAway?: string;
}) {
  const h = home ?? 0;
  const a = away ?? 0;
  const total = h + a;
  const homePct = total > 0 ? (h / total) * 100 : 50;
  const awayPct = 100 - homePct;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm font-semibold text-text-primary">
        <span>{formatHome ?? home ?? "—"}</span>
        <span className="text-xs font-normal text-text-secondary">{label}</span>
        <span>{formatAway ?? away ?? "—"}</span>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-border-default">
        <div className="bg-accent" style={{ width: `${homePct}%` }} />
        <div className="bg-text-muted" style={{ width: `${awayPct}%` }} />
      </div>
    </div>
  );
}
