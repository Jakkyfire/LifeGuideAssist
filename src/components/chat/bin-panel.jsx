import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BinSchedule } from "@/components/chat/bin-schedule";
import { lookupBins } from "@/lib/bin-hero";

/**
 * Bin panel: the postcode the assistant used is pre-filled in the bar so the
 * user can re-run the lookup for any other postcode without asking again.
 */
export function BinPanel({ postcode, data }) {
  const [value, setValue] = useState(postcode ?? "");
  const [house, setHouse] = useState("");
  const [result, setResult] = useState(data ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setValue(postcode ?? "");
    setResult(data ?? null);
  }, [postcode, data]);

  async function run(event) {
    event?.preventDefault();
    const query = value.trim();
    if (!query || loading) return;
    setLoading(true);
    try {
      setResult(await lookupBins(query, house.trim() || undefined));
    } catch (error) {
      setResult({ postcode: query, error: error?.message ?? "Lookup failed." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="scrollbar-slim h-full overflow-y-auto px-4 py-4">
      <form onSubmit={run} className="flex items-center gap-2">
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Postcode, e.g. HU5 2EG"
          aria-label="Postcode"
          className="h-9 flex-1 rounded-xl uppercase"
        />
        <Input
          value={house}
          onChange={(event) => setHouse(event.target.value)}
          placeholder="No."
          aria-label="House number"
          className="h-9 w-16 rounded-xl"
        />
        <Button type="submit" size="icon-sm" className="h-9 w-9 rounded-xl" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </form>

      <div className="mt-4">
        {result ? (
          <BinSchedule data={result} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Enter a UK postcode to see household collection dates.
          </p>
        )}
      </div>
    </div>
  );
}
