import { ExternalLink } from "lucide-react";
/**
 * Every link the agent mentions is filed into a container card:
 * site logo (favicon) first, then the website name.
 */
export function ResourceCards({ links }) {
  if (links.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">
        Referenced Resources & Links
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {links.map((link, idx) => (
          <a
            key={`${link.url}-${idx}`}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-card/60 p-2.5 transition-all duration-200 hover:border-primary/50 hover:bg-card hover:shadow-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background p-1 shadow-2xs">
                <img
                  src={`https://www.google.com/s2/favicons?sz=64&domain=${link.host}`}
                  alt=""
                  width={20}
                  height={20}
                  loading="lazy"
                  className="h-4 w-4 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-foreground group-hover:text-primary">
                  {link.name}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {link.host}
                </span>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
            </div>

            {/* URL Container */}
            <div className="rounded-md bg-muted/50 px-2 py-1 font-mono text-[10px] text-muted-foreground truncate border border-border/40">
              {link.url}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
/** Pull unique https links out of assistant markdown/plain text. */
export function extractLinks(text) {
  const found = new Map();
  const markdown = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const bare = /(?<!\()\bhttps?:\/\/[^\s<>)"']+/g;
  for (const match of text.matchAll(markdown)) {
    add(found, match[2], match[1]);
  }
  for (const match of text.matchAll(bare)) {
    add(found, match[0]);
  }
  return [...found.values()].slice(0, 8);
}
function add(map, rawUrl, name) {
  const url = rawUrl.replace(/[.,;:]+$/, "");
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (map.has(url)) return;
    map.set(url, { url, host, name: name?.trim() || prettyName(host) });
  } catch {
    /* ignore malformed urls */
  }
}
function prettyName(host) {
  const base = host.split(".")[0] ?? host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}
