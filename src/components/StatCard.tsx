import type { LucideIcon } from "lucide-react";
import Card from "@/components/ui/Card";

export default function StatCard({
  icon: Icon,
  value,
  label,
}: {
  icon: LucideIcon;
  value: string;
  label: string;
}) {
  return (
    <Card className="flex items-center gap-4 hover:border-border-default">
      <div className="rounded-md bg-background p-2.5 text-accent">
        <Icon size={22} strokeWidth={2} />
      </div>
      <div>
        <p className="font-display text-2xl font-bold text-text-primary">
          {value}
        </p>
        <p className="text-sm text-text-secondary">{label}</p>
      </div>
    </Card>
  );
}
