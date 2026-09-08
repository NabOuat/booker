"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState, useTransition } from "react";

export default function SearchInput({
  basePath,
  extraParams,
  defaultValue,
  placeholder,
}: {
  basePath: string;
  extraParams: Record<string, string | number | undefined>;
  defaultValue: string;
  placeholder: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [, startTransition] = useTransition();

  function update(next: string) {
    setValue(next);
    const search = new URLSearchParams();
    Object.entries(extraParams).forEach(([key, val]) => {
      if (val !== undefined) search.set(key, String(val));
    });
    if (next) search.set("q", next);
    startTransition(() => {
      router.push(`${basePath}?${search.toString()}`);
    });
  }

  return (
    <div className="relative">
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
      />
      <input
        value={value}
        onChange={(e) => update(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-border-default bg-background py-2 pl-9 pr-3 text-sm text-text-primary focus:border-accent sm:w-56"
      />
    </div>
  );
}
