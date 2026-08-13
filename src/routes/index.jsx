import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Globe, Layers, MapPin, Mic, Paperclip, Recycle, Sparkle } from "lucide-react";
import logo from "@/assets/resource-bot-logo.png";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Resource Bot — Agentic research workspace" },
      {
        name: "description",
        content:
          "Resource Bot is an agentic assistant that maps places, previews live web pages and checks household bin collection dates beside every conversation.",
      },
      { property: "og:title", content: "Resource Bot — Agentic research workspace" },
      {
        property: "og:description",
        content:
          "Maps, live web previews and bin collection lookups in one soulful agentic chat workspace.",
      },
    ],
  }),
  component: Landing,
});
const CAPABILITIES = [
  {
    icon: MapPin,
    title: "Maps on demand",
    body: "Ask about any address or postcode and an interactive map opens in the side panel.",
  },
  {
    icon: Globe,
    title: "Live web previews",
    body: "The agent opens real pages and searches next to the conversation, not as dead links.",
  },
  {
    icon: Recycle,
    title: "Collection lookups",
    body: "Household waste, recycling and garden schedules pulled from a live service.",
  },
  {
    icon: Layers,
    title: "Resource containers",
    body: "Every link the agent finds is filed into a neat card with the site's logo and name.",
  },
  {
    icon: Paperclip,
    title: "Bring your own files",
    body: "Attach documents to a conversation and ask questions about what's inside them.",
  },
  {
    icon: Mic,
    title: "Talk it through",
    body: "Speak your question instead of typing, and let the answer read itself back.",
  },
];
const STEPS = [
  {
    step: "01",
    title: "Ask in plain words",
    body: "No syntax, no filters. Describe what you're trying to find out.",
  },
  {
    step: "02",
    title: "Watch the tools run",
    body: "Maps, pages and schedules are fetched live and shown as they arrive.",
  },
  {
    step: "03",
    title: "Keep the good bits",
    body: "Results stay in the panel and the conversation is saved to your account.",
  },
];
function Landing() {
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth
      .getSession()
      .then(({ data }) => setSignedIn(Boolean(data?.session)))
      .catch(() => setSignedIn(false));
  }, []);
  return (
    <div className="app-backdrop min-h-screen overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Resource Bot" width={36} height={36} className="h-9 w-9" />
          <span className="font-display text-sm font-semibold">Resource Bot</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="secondary">
            <Link to={signedIn ? "/chat" : "/auth"}>{signedIn ? "Open workspace" : "Sign in"}</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 pb-28">
        {/* Hero */}
        <section className="relative pt-14 sm:pt-24">
          <div className="soul-aura -z-10" aria-hidden="true" />
          <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <Sparkle className="h-3.5 w-3.5 text-tool" />
            agentic research desk
          </span>
          <h1 className="mt-6 max-w-4xl font-display text-4xl leading-[1.02] font-semibold sm:text-6xl lg:text-7xl">
            Ask once. Watch the <span className="text-soul">tools run</span> beside the answer.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Resource Bot streams its thinking, calls real tools and files every map, page and
            schedule into a panel you can keep working from.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              className="gap-2"
              onClick={() => navigate({ to: signedIn ? "/chat" : "/auth" })}
            >
              {signedIn ? "Open workspace" : "Start a conversation"}
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button asChild size="lg" variant="ghost">
              <a href="#capabilities">See what it can do</a>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Free to try without an account · conversations saved once you sign in
          </p>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="mt-24 scroll-mt-24">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            Built for real errands, not demos
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <article
                key={item.title}
                className="glass-panel rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mt-24">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Three steps, no setup</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((item) => (
              <article key={item.step} className="rounded-3xl border border-border/70 p-6">
                <span className="font-mono text-xs text-tool">{item.step}</span>
                <h3 className="mt-3 font-display text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="relative mt-24 overflow-hidden rounded-[2rem] border border-border/70 px-8 py-14 text-center">
          <div className="soul-aura" aria-hidden="true" />
          <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">
            What are we looking into?
          </h2>
          <p className="relative mx-auto mt-4 max-w-lg text-sm text-muted-foreground sm:text-base">
            Open the workspace and start with a place, a postcode or a question.
          </p>
          <div className="relative mt-8 flex justify-center">
            <Button
              size="lg"
              className="gap-2"
              onClick={() => navigate({ to: signedIn ? "/chat" : "/auth" })}
            >
              Open Resource Bot
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 pb-10 text-xs text-muted-foreground">
        Resource Bot · maps, web previews and household collection dates
      </footer>
    </div>
  );
}
