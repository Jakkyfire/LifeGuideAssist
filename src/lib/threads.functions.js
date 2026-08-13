import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const listThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("chat_threads")
      .select("id, title, created_at, updated_at")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });
export const createThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => input ?? {})
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("chat_threads")
      .insert({
        user_id: context.userId,
        title: data.title?.slice(0, 80) || "New conversation",
      })
      .select("id, title, created_at, updated_at")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });
export const renameThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("chat_threads")
      .update({ title: data.title.slice(0, 80) })
      .eq("id", data.threadId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const deleteThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("chat_threads").delete().eq("id", data.threadId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const getThreadMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => input)
  .handler(async ({ data, context }) => {
    const [thread, messages] = await Promise.all([
      context.supabase
        .from("chat_threads")
        .select("id, title, created_at, updated_at")
        .eq("id", data.threadId)
        .maybeSingle(),
      context.supabase
        .from("chat_messages")
        .select("id, role, parts, message_id, created_at")
        .eq("thread_id", data.threadId)
        .order("created_at", { ascending: true }),
    ]);
    if (thread.error) throw new Error(thread.error.message);
    if (messages.error) throw new Error(messages.error.message);
    if (!thread.data) {
      return {
        thread: { id: data.threadId, title: "New conversation" },
        messages: [],
      };
    }
    return {
      thread: thread.data,
      // parts are serialized as JSON text so the RPC payload stays typed/serializable
      messages: (messages.data ?? []).map((row) => ({
        id: row.message_id ?? row.id,
        role: row.role,
        partsJson: JSON.stringify(row.parts ?? []),
      })),
    };
  });
