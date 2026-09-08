import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-accent text-background hover:bg-accent-secondary active:scale-[0.98]",
  secondary:
    "bg-background-secondary text-text-primary border border-border-default hover:border-accent active:scale-[0.98]",
};

type ButtonLinkProps = {
  href: string;
  variant?: Variant;
  icon?: ReactNode;
  children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "href" | "className">;

export default function ButtonLink({
  href,
  variant = "primary",
  icon,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold transition-colors ${VARIANT_CLASSES[variant]}`}
      {...props}
    >
      {icon}
      {children}
    </Link>
  );
}
