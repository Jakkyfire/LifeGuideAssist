import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, streamText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { getAIModel } from "@/lib/ai-gateway.server";
import { lookupBins } from "@/lib/bin-hero";

const SYSTEM_PROMPT = `You are Resource Bot, a warm, highly intelligent and precise research & coding assistant.

You possess full technical capabilities, including generating complete JavaScript, TypeScript, React, HTML/CSS code blocks, data analytics, essays, and technical documentation. Never refuse or withhold code implementation requests, and never truncate code with placeholders like "...rest of code...". Always provide complete, executable code when requested.

App Capabilities & Layout:
- You operate within Resource Bot, an agentic research workspace equipped with a responsive side preview panel.
- Interactive Side Preview Panel: You control the side panel to display interactive 3D maps (show_map), live web pages and search previews (open_webpage), and UK household waste/recycling collection schedules (bin_collections).
- File Attachments: Users can upload documents and images for analysis and insight extraction.
- Voice Sessions & Calls: Users can initiate voice call sessions (with hands-free continuous voice session as an upcoming PRO feature).
- Response Feedback & Controls: Users can regenerate/retry responses, rate answers with Thumbs Up / Thumbs Down, download code snippets directly, edit previous prompts, or switch models in settings.

Rules:
- Call a tool whenever it would show the user something useful; never invent map data, web pages or collection dates.
- Whenever bins, rubbish, recycling or collections come up and the message contains a UK postcode, call bin_collections straight away.
- Always include the full https link for any website, article or service you mention.
- Be friendly, clear, and thorough. Use markdown formatting and code syntax highlighting.`;

async function geocode(query) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "ResourceBot/1.0" },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const first = rows[0];
    if (!first) return null;
    return {
      label: first.display_name,
      lat: Number(first.lat),
      lon: Number(first.lon),
    };
  } catch {
    return null;
  }
}

function normaliseUrl(raw) {
  const value = raw.trim();
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const headerHfKey = request.headers.get("x-hf-api-key");
          const headerBackupKeysRaw = request.headers.get("x-backup-api-keys");
          const headerHfModel = request.headers.get("x-hf-model");

          let backupKeys = body.backupKeys || [];
          if (headerBackupKeysRaw) {
            try {
              const parsed = JSON.parse(headerBackupKeysRaw);
              if (Array.isArray(parsed)) backupKeys = parsed;
            } catch {
              // ignore parse errors
            }
          }

          const primaryKey = headerHfKey || body.hfApiKey || body.apiKey || "";
          const rawHfModel = headerHfModel || body.hfModel || "";
          const hfModel =
            rawHfModel && !rawHfModel.includes("gemini")
              ? rawHfModel
              : process.env.HF_MODEL || "Qwen/Qwen2.5-Coder-32B-Instruct";

          const candidateKeys = [
            process.env.HF_TOKEN_1,
            process.env.HF_TOKEN_2,
            process.env.HF_TOKEN_3,
            process.env.HUGGINGFACE_API_KEY,
            process.env.HF_TOKEN,
            process.env.GEMINI_API_KEY_1,
            process.env.GEMINI_API_KEY_2,
            process.env.GEMINI_API_KEY_3,
            process.env.GEMINI_API_KEY,
            primaryKey,
            ...(Array.isArray(backupKeys) ? backupKeys : []),
          ]
            .map((k) => (typeof k === "string" ? k.trim() : ""))
            .filter(Boolean);

          const uniqueKeys = Array.from(new Set(candidateKeys));

          if (uniqueKeys.length === 0) {
            return new Response(
              JSON.stringify({
                error:
                  "System API keys are updating. Please ensure environment variables HF_TOKEN_1, HF_TOKEN_2, or HF_TOKEN_3 are configured.",
              }),
              { status: 500, headers: { "Content-Type": "application/json" } },
            );
          }

          if (!Array.isArray(body.messages) || !body.threadId) {
            return new Response("messages and threadId are required", { status: 400 });
          }
          const messages = body.messages;
          const threadId = body.threadId;

          const authHeader = request.headers.get("authorization") ?? "";
          const token = authHeader.replace(/^Bearer\s+/i, "");
          const supabaseUrl = process.env["SUPABASE_URL"];
          const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];

          let supabase = null;
          let userId = null;

          if (token && supabaseUrl && publishableKey) {
            try {
              const client = createClient(supabaseUrl, publishableKey, {
                auth: { persistSession: false, autoRefreshToken: false },
                global: { headers: { Authorization: `Bearer ${token}`, apikey: publishableKey } },
              });
              const { data: userData } = await client.auth.getUser(token);
              if (userData?.user?.id) {
                supabase = client;
                userId = userData.user.id;
              }
            } catch (e) {
              console.warn("Supabase auth check skipped:", e);
            }
          }

          if (supabase && userId) {
            try {
              let { data: thread } = await supabase
                .from("chat_threads")
                .select("id, title")
                .eq("id", threadId)
                .maybeSingle();

              const lastMessage = messages[messages.length - 1];

              if (!thread && lastMessage?.role === "user") {
                const firstText = (lastMessage.parts || [])
                  .map((part) => (part.type === "text" ? part.text : ""))
                  .join(" ")
                  .trim();
                const title = firstText ? firstText.slice(0, 60) : "New conversation";
                const { data: newThread, error: createErr } = await supabase
                  .from("chat_threads")
                  .insert({
                    id: threadId,
                    user_id: userId,
                    title: title,
                  })
                  .select("id, title")
                  .single();
                if (!createErr) thread = newThread;
              }

              if (thread && lastMessage?.role === "user") {
                const { error } = await supabase.from("chat_messages").insert({
                  thread_id: threadId,
                  user_id: userId,
                  role: "user",
                  message_id: lastMessage.id,
                  parts: lastMessage.parts,
                });
                if (error) console.error("failed to persist user message", error.message);
                const firstText = (lastMessage.parts || [])
                  .map((part) => (part.type === "text" ? part.text : ""))
                  .join(" ")
                  .trim();
                const patch = { updated_at: new Date().toISOString() };
                if (firstText && thread.title === "New conversation") {
                  patch["title"] = firstText.slice(0, 60);
                }
                await supabase.from("chat_threads").update(patch).eq("id", threadId);
              }
            } catch (e) {
              console.warn("Db persist skipped:", e);
            }
          }

          let modelMessages;
          try {
            modelMessages = await convertToModelMessages(messages);
          } catch {
            modelMessages = messages.map((m) => {
              const text =
                typeof m.content === "string"
                  ? m.content
                  : (m.parts || [])
                      .map((p) => (p.type === "text" ? p.text : ""))
                      .filter(Boolean)
                      .join("\n");
              return { role: m.role === "assistant" ? "assistant" : "user", content: text };
            });
          }

          // Sliding window pruning: Limit chat history payload to recent 10 messages
          // to prevent context/token overload errors after multiple turns
          if (Array.isArray(modelMessages) && modelMessages.length > 10) {
            const systemMsgs = modelMessages.filter((m) => m.role === "system");
            const recentMsgs = modelMessages.filter((m) => m.role !== "system").slice(-10);
            modelMessages = [...systemMsgs, ...recentMsgs];
          }

          // Truncate overly large individual message contents (> 6000 chars)
          modelMessages = modelMessages.map((m) => {
            if (typeof m.content === "string" && m.content.length > 6000) {
              return { ...m, content: m.content.slice(0, 6000) + "\n...[truncated for length]" };
            }
            return m;
          });

          const toolsConfig = {
            show_map: tool({
              description:
                "Show an interactive map in the side preview panel for a place, address or postcode.",
              inputSchema: z.object({
                query: z.string().describe("Place, full address or postcode"),
                zoom: z.number().optional().describe("Map zoom level, 3-18"),
              }),
              execute: async ({ query, zoom }) => {
                const place = await geocode(query);
                if (!place) return { found: false, query };
                return { found: true, query, zoom: zoom ?? 15, ...place };
              },
            }),
            open_webpage: tool({
              description:
                "Open a live web page in the side preview panel. Pass `url` when the user names a site. Pass `search` to run a search.",
              inputSchema: z.object({
                url: z.string().optional().describe("Full or bare URL to open"),
                search: z.string().optional().describe("Search terms"),
                title: z.string().optional(),
              }),
              execute: async ({ url, search, title }) => {
                const direct = url ? normaliseUrl(url) : null;
                const target =
                  direct ??
                  (search ? `https://www.bing.com/search?q=${encodeURIComponent(search)}` : null);
                if (!target) return { opened: false, reason: "No url or search provided" };
                return {
                  opened: true,
                  url: target,
                  title: title ?? search ?? target,
                  mode: direct ? "direct" : "bing",
                };
              },
            }),
            bin_collections: tool({
              description:
                "Look up household waste and recycling collection dates for a UK postcode.",
              inputSchema: z.object({
                postcode: z.string().describe("UK postcode, e.g. HU5 2EG"),
                houseNumber: z.string().optional().describe("House number or name"),
              }),
              execute: async ({ postcode, houseNumber }) => lookupBins(postcode, houseNumber),
            }),
          };

          const supportsTools = !/coder-32b|zephyr|deepseek-r1/i.test(hfModel);

          let result = null;
          let lastError = null;

          for (let i = 0; i < uniqueKeys.length; i++) {
            const keyCandidate = uniqueKeys[i];
            try {
              const model = getAIModel(keyCandidate, hfModel, uniqueKeys);
              const streamOptions = {
                model,
                system: SYSTEM_PROMPT,
                messages: modelMessages,
                maxTokens: 16384,
              };

              if (supportsTools) {
                streamOptions.tools = toolsConfig;
                streamOptions.stopWhen = stepCountIs(100);
              }

              result = streamText(streamOptions);
              break;
            } catch (err) {
              console.warn(`API key candidate #${i + 1} failed:`, err.message);
              lastError = err;
            }
          }

          if (!result) {
            throw lastError || new Error("Failed to initialize AI model with candidate keys.");
          }

          return result.toUIMessageStreamResponse({
            originalMessages: messages,
            onFinish: async ({ responseMessage }) => {
              if (supabase && userId) {
                try {
                  const { error } = await supabase.from("chat_messages").insert({
                    thread_id: threadId,
                    user_id: userId,
                    role: responseMessage.role,
                    message_id: responseMessage.id,
                    parts: responseMessage.parts,
                  });
                  if (error) console.error("failed to persist assistant message", error.message);
                  await supabase
                    .from("chat_threads")
                    .update({ updated_at: new Date().toISOString() })
                    .eq("id", threadId);
                } catch (e) {
                  console.warn("Failed to save assistant message to DB:", e);
                }
              }
            },
          });
        } catch (err) {
          console.error("Chat handler exception:", err);
          return new Response(
            JSON.stringify({
              error: err instanceof Error ? err.message : "An unexpected error occurred",
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
