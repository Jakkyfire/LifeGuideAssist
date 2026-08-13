import { ExternalLink, MapPin, Trash, X, Globe, Monitor, Tablet, Smartphone, FileText } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BinPanel } from "@/components/chat/bin-panel";
import { MessageResponse } from "@/components/ai-elements/message";

const Map3D = lazy(() =>
  import("@/components/chat/map-3d").then((module) => ({ default: module.Map3D })),
);

export function PreviewPanel({ preview, onClose, isResizing = false }) {
  const [deviceFrame, setDeviceFrame] = useState("desktop"); // 'desktop' | 'tablet' | 'mobile'

  if (preview.kind === "none") return null;

  return (
    <section className={`glass-panel flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border shadow-sm ${isResizing ? "pointer-events-none select-none" : ""}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5 bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
            {preview.kind === "map" ? (
              <MapPin className="h-3.5 w-3.5" />
            ) : preview.kind === "bins" ? (
              <Trash className="h-3.5 w-3.5" />
            ) : preview.kind === "text" ? (
              <FileText className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Globe className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xs font-semibold">
              {preview.kind === "map"
                ? preview.label
                : preview.kind === "bins"
                  ? `Collections · ${preview.postcode}`
                  : preview.title || "Response Preview"}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {preview.kind === "map"
                ? "Built-in 3D Map"
                : preview.kind === "bins"
                  ? "Built-in Bin Schedule"
                  : preview.kind === "text"
                    ? "Formatted Output Preview"
                    : "Web Preview"}
            </p>
          </div>
        </div>

        {/* Device Viewport Toggle for Web Previews */}
        <div className="flex items-center gap-1">
          {preview.kind === "web" && (
            <div className="flex rounded-lg border border-border bg-muted/40 p-0.5 mr-1">
              <button
                type="button"
                onClick={() => setDeviceFrame("desktop")}
                title="Desktop View"
                className={`p-1 rounded text-xs transition-colors ${
                  deviceFrame === "desktop" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeviceFrame("tablet")}
                title="Tablet View (768px)"
                className={`p-1 rounded text-xs transition-colors ${
                  deviceFrame === "tablet" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeviceFrame("mobile")}
                title="Mobile View (375px)"
                className={`p-1 rounded text-xs transition-colors ${
                  deviceFrame === "mobile" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {preview.kind === "web" ? (
            <Button asChild variant="ghost" size="icon-sm" aria-label="Open in new tab" className="h-7 w-7">
              <a href={preview.url} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          ) : null}
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close preview" className="h-7 w-7">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 relative bg-muted/10 overflow-auto flex justify-center items-start p-2">
        {/* Built-in 3D Map View */}
        {preview.kind === "map" ? (
          <div className="h-full w-full rounded-xl overflow-hidden border border-border/50">
            <ClientOnly
              fallback={
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Loading 3D vector map…
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Loading 3D vector map…
                  </div>
                }
              >
                <Map3D
                  lat={preview.lat}
                  lon={preview.lon}
                  zoom={preview.zoom}
                  label={preview.label}
                />
              </Suspense>
            </ClientOnly>
          </div>
        ) : null}

        {/* Built-in Bin Schedule View */}
        {preview.kind === "bins" ? (
          <div className="h-full w-full rounded-xl overflow-y-auto border border-border/50 bg-background p-2">
            <BinPanel postcode={preview.postcode} data={preview.data} />
          </div>
        ) : null}

        {/* Text / Markdown Output Preview */}
        {preview.kind === "text" ? (
          <div className="h-full w-full rounded-xl overflow-y-auto border border-border/50 bg-background p-4 prose max-w-none text-xs leading-relaxed dark:prose-invert sm:text-sm">
            <MessageResponse>{preview.content || ""}</MessageResponse>
          </div>
        ) : null}

        {/* Web Preview with Responsive Frames */}
        {preview.kind === "web" ? (
          <div
            className={`h-full transition-all duration-300 mx-auto rounded-xl overflow-hidden border border-border shadow-md bg-background ${
              deviceFrame === "mobile"
                ? "w-[375px] max-w-full"
                : deviceFrame === "tablet"
                  ? "w-[768px] max-w-full"
                  : "w-full"
            }`}
          >
            <iframe
              title={preview.title}
              className="h-full w-full border-0 bg-background"
              src={preview.url}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
