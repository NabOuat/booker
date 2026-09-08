import type { ComponentProps } from "react";

export default function Card({
  children,
  className = "",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={`card-shadow rounded-lg border border-border-default bg-background-secondary p-4 transition-all hover:-translate-y-0.5 hover:border-accent ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
