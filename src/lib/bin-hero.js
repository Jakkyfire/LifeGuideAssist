/**
 * Custom bin-collection lookup.
 *
 * Ported from the original standalone app's Bin Hero logic: resolve the
 * postcode to a list of addresses, pick the matching property (by house
 * number when given), then read today's status and the upcoming schedule.
 * Runs in the browser and on the server — the endpoint allows CORS.
 */
const BIN_ENDPOINT = "https://home-bin-hero.lovable.app/mcp";

async function callBinTool(name, args) {
  const res = await fetch(BIN_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });

  const raw = await res.text();
  const line = raw.split("\n").find((entry) => entry.startsWith("data:")) ?? raw;
  const message = JSON.parse(line.replace(/^data:\s*/, ""));
  if (message.error) throw new Error(message.error.message ?? "Bin service error");
  const result = message.result ?? {};
  if (result.isError) throw new Error(result.content?.[0]?.text ?? "Bin service error");
  return result.structuredContent ?? JSON.parse(result.content?.[0]?.text ?? "{}");
}

/** Normalise a free-text postcode: "bs15tr" -> "BS1 5TR". */
export function normalisePostcode(value) {
  const cleaned = String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (cleaned.length < 5)
    return String(value ?? "")
      .toUpperCase()
      .trim();
  return `${cleaned.slice(0, cleaned.length - 3)} ${cleaned.slice(-3)}`;
}

const BIN_COLOURS = [
  [/food/i, "food"],
  [/garden|green|brown/i, "garden"],
  [/recycl|paper|card|glass|plastic|mixed|blue/i, "recycling"],
  [/general|household|refuse|rubbish|black|domestic|waste|grey|gray/i, "general"],
];

export function binKind(name) {
  for (const [pattern, kind] of BIN_COLOURS) {
    if (pattern.test(String(name))) return kind;
  }
  return "other";
}

/**
 * Look up collections for a postcode.
 * Always resolves — failures come back as `{ error }` so the model and the UI
 * can explain them instead of throwing.
 */
export async function lookupBins(rawPostcode, houseNumber) {
  const postcode = normalisePostcode(rawPostcode);
  if (!/^[A-Z]{1,2}\d{1,2}[A-Z]?\s\d[A-Z]{2}$/.test(postcode)) {
    return { postcode, error: `"${rawPostcode}" doesn't look like a UK postcode.` };
  }

  let addresses = [];
  try {
    const found = await callBinTool("find_addresses", { postcode });
    addresses = Array.isArray(found?.addresses) ? found.addresses : [];
  } catch (error) {
    return { postcode, error: error?.message ?? "Address lookup failed." };
  }

  if (addresses.length === 0) {
    return { postcode, error: `No addresses found for ${postcode}.` };
  }

  let selected = addresses[0];
  if (houseNumber) {
    const needle = String(houseNumber).toLowerCase();
    const match = addresses.find((entry) =>
      String(entry.address ?? "")
        .toLowerCase()
        .includes(needle),
    );
    if (match) selected = match;
  }

  const [statusResult, scheduleResult] = await Promise.allSettled([
    callBinTool("get_bin_status_today", { uprn: selected.uprn }),
    callBinTool("get_bin_collections", { uprn: selected.uprn, limit: 6 }),
  ]);

  const collections =
    scheduleResult.status === "fulfilled" && Array.isArray(scheduleResult.value?.collections)
      ? scheduleResult.value.collections.map((entry) => ({
          formatted: entry.formatted ?? entry.date ?? "",
          date: entry.date ?? null,
          bins: (entry.bins ?? []).map((bin) => ({
            name: bin.name ?? String(bin),
            kind: binKind(bin.name ?? bin),
          })),
        }))
      : [];

  return {
    postcode,
    address: selected.address ?? postcode,
    uprn: selected.uprn ?? null,
    status:
      statusResult.status === "fulfilled"
        ? (statusResult.value?.summary ?? "Schedule loaded.")
        : "Schedule loaded.",
    addressChoices: addresses.slice(0, 8).map((entry) => entry.address ?? ""),
    collections,
    ...(collections.length === 0 ? { error: "No upcoming collections returned." } : {}),
  };
}
