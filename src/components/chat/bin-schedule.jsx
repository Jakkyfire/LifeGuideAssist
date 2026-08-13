import { CalendarDays, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const KIND_STYLES = {
  general: "bg-muted text-foreground/80 ring-border",
  recycling: "bg-tool/15 text-tool ring-tool/30",
  garden: "bg-emerald-500/15 text-emerald-600 ring-emerald-500/30 dark:text-emerald-400",
  food: "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-400",
  other: "bg-primary/10 text-primary ring-primary/25",
};

/** Shared renderer for a bin lookup — used in the chat and in the preview panel. */
export function BinSchedule({ data, compact = false }) {
  if (!data) return null;
  const collections = data.collections ?? [];

  return (
    <div className={cn("w-full", compact ? "" : "rounded-2xl border border-border bg-card/60 p-4")}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Trash2 className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold">{data.postcode}</p>
          <p className="truncate text-xs text-muted-foreground">{data.address ?? ""}</p>
        </div>
      </div>

      {data.status ? (
        <p className="mt-3 rounded-xl bg-tool/10 px-3 py-2 text-xs font-medium text-tool">
          {data.status}
        </p>
      ) : null}

      {data.error && collections.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{data.error}</p>
      ) : null}

      {collections.length > 0 ? (
        <ul className="mt-3 divide-y divide-border/70">
          {collections.map((entry, index) => (
            <li key={index} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">{entry.formatted}</span>
              </span>
              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                {(entry.bins ?? []).map((bin, binIndex) => (
                  <span
                    key={binIndex}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                      KIND_STYLES[bin.kind] ?? KIND_STYLES.other,
                    )}
                  >
                    {bin.name}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
