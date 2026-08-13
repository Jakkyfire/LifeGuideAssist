import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  LogOut,
  MessageSquarePlus,
  Trash2,
  PanelLeftClose,
  Settings,
  Crown,
  Key,
  User,
  CheckCircle2,
  Search,
  X,
  MoreVertical,
  RotateCcw,
  Download,
  Sliders,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import logo from "@/assets/resource-bot-logo.png";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatarMenu } from "@/components/user-avatar-menu";
import { supabase } from "@/integrations/supabase/client";
import { createThread, deleteThread, listThreads } from "@/lib/threads.functions";
import { cn } from "@/lib/utils";

export function ChatSidebar({ activeThreadId, onClose }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isPremium, setIsPremium] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [userAvatar, setUserAvatar] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state for sidebar actions
  const [restartTargetThread, setRestartTargetThread] = useState(null);
  const [settingsTargetThread, setSettingsTargetThread] = useState(null);
  const [threadModel, setThreadModel] = useState("gemini-1.5-flash");

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.email) {
        setUserEmail(data.user.email);
      }
    }
    loadUser();

    const loadProfileData = () => {
      setIsPremium(localStorage.getItem("is_premium") === "true");
      setUserAvatar(
        localStorage.getItem("user_custom_avatar") ||
          "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop",
      );
    };
    loadProfileData();
    window.addEventListener("storage", loadProfileData);
    return () => window.removeEventListener("storage", loadProfileData);
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    };
    window.addEventListener("chat_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("chat_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [queryClient]);

  const fetchThreads = useServerFn(listThreads);
  const addThread = useServerFn(createThread);
  const removeThread = useServerFn(deleteThread);
  const threads = useQuery({
    queryKey: ["threads"],
    queryFn: async () => {
      let serverThreads = [];
      try {
        const res = await fetchThreads();
        if (Array.isArray(res)) serverThreads = res;
        else if (Array.isArray(res?.data)) serverThreads = res.data;
      } catch (err) {
        console.warn("Could not fetch server threads:", err);
      }

      let localThreads = [];
      try {
        localThreads = JSON.parse(localStorage.getItem("chat_threads_index") || "[]");
      } catch (err) {
        console.warn("Could not parse local chat_threads_index:", err);
      }

      const threadMap = new Map();
      [...serverThreads, ...localThreads].forEach((t) => {
        if (!t || !t.id) return;
        if (!threadMap.has(t.id)) {
          threadMap.set(t.id, t);
        } else {
          const existing = threadMap.get(t.id);
          threadMap.set(t.id, {
            ...existing,
            ...t,
            title: t.title && t.title !== "New conversation" ? t.title : existing.title,
          });
        }
      });

      const merged = Array.from(threadMap.values());
      merged.sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0),
      );
      return merged;
    },
  });

  const threadList = Array.isArray(threads.data) ? threads.data : [];

  const filteredThreads = threadList.filter((t) =>
    (t.title || "Untitled Chat").toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const remove = useMutation({
    mutationFn: async (threadId) => {
      try {
        await removeThread({ data: { threadId } });
      } catch (e) {
        console.warn("Server delete thread skipped:", e);
      }
      try {
        const localIndex = JSON.parse(localStorage.getItem("chat_threads_index") || "[]");
        const nextIndex = localIndex.filter((t) => t.id !== threadId);
        localStorage.setItem("chat_threads_index", JSON.stringify(nextIndex));
        localStorage.removeItem(`chat_history_${threadId}`);
        window.dispatchEvent(new Event("chat_updated"));
      } catch (e) {
        console.warn("Local storage delete thread failed:", e);
      }
      return { ok: true };
    },
    onSuccess: async (_data, threadId) => {
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
      if (threadId === activeThreadId) navigate({ to: "/chat" });
      toast.success("Conversation deleted.");
    },
    onError: () => toast.error("Could not delete that conversation"),
  });

  const handleRestartConversation = (threadId) => {
    try {
      localStorage.removeItem(`chat_history_${threadId}`);
      window.dispatchEvent(new Event("chat_updated"));
      toast.success("Conversation history restarted!");
      setRestartTargetThread(null);
      if (threadId === activeThreadId) {
        window.location.reload();
      }
    } catch (e) {
      console.error("Could not restart conversation:", e);
      toast.error("Failed to restart conversation.");
    }
  };

  const handleExportChat = (thread) => {
    try {
      const historyKey = `chat_history_${thread.id}`;
      const raw = localStorage.getItem(historyKey) || "[]";
      const messages = JSON.parse(raw);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(messages, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `chat-${thread.title || "conversation"}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      toast.success("Exported chat history JSON file!");
    } catch (e) {
      toast.error("Could not export chat file.");
    }
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/90 backdrop-blur-xl text-xs">
      <div className="flex items-center gap-2.5 px-3 py-3">
        <Link to="/chat" className="flex items-center gap-2.5 min-w-0 flex-1">
          <img src={logo} alt="Resource Bot" width={32} height={32} className="h-8 w-8 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-xs font-bold leading-tight truncate">Resource Bot</p>
            <p className="text-[10px] text-muted-foreground truncate">Agentic research desk</p>
          </div>
        </Link>
        {onClose ? (
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Hide sidebar" className="h-7 w-7">
            <PanelLeftClose className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      <div className="space-y-1.5 px-2.5">
        <Button
          size="sm"
          className="w-full justify-start gap-2 text-xs font-semibold h-8"
          onClick={() => navigate({ to: "/chat/$threadId", params: { threadId: crypto.randomUUID() } })}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          New conversation
        </Button>

        <Link to="/premium" className="block">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold h-8 text-foreground"
          >
            <Crown className="h-3.5 w-3.5 text-amber-500" />
            {isPremium ? "Manage Premium" : "Upgrade to Premium"}
          </Button>
        </Link>
      </div>

      <div className="scrollbar-slim mt-3 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
        <div className="space-y-1">
          <p className="px-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            History
          </p>
          {/* Search Bar */}
          <div className="relative flex items-center px-1">
            <Search className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-border bg-background/50 pl-7 pr-7 py-1 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="space-y-0.5 pt-1">
          {threads.isLoading ? <p className="px-2 text-xs text-muted-foreground">Loading…</p> : null}
          {filteredThreads.length === 0 && !threads.isLoading ? (
            <p className="px-2 text-xs text-muted-foreground">
              {searchQuery ? "No matching conversations." : "No conversations yet."}
            </p>
          ) : null}
          {filteredThreads.map((thread, idx) => (
            <div
              key={thread.id ? `${thread.id}-${idx}` : idx}
              className={cn(
                "group flex items-center gap-1 rounded-md px-1 transition-colors",
                thread.id === activeThreadId ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/50 text-muted-foreground hover:text-foreground",
              )}
            >
              <Link
                to="/chat/$threadId"
                params={{ threadId: thread.id }}
                className="min-w-0 flex-1 truncate px-1.5 py-1.5 text-xs"
              >
                {thread.title || "Untitled Chat"}
              </Link>

              {/* Three Dots (...) Actions Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Conversation options"
                  >
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44 rounded-xl border-border bg-card p-1 shadow-lg z-50">
                  <DropdownMenuItem
                    onClick={() => setRestartTargetThread(thread)}
                    className="flex items-center gap-2 text-xs cursor-pointer rounded-lg px-2 py-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-amber-500" />
                    <span>Restart Conversation</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSettingsTargetThread(thread)}
                    className="flex items-center gap-2 text-xs cursor-pointer rounded-lg px-2 py-1.5"
                  >
                    <Sliders className="h-3.5 w-3.5 text-primary" />
                    <span>Chat Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1 bg-border/60" />
                  <DropdownMenuItem
                    onClick={() => remove.mutate(thread.id)}
                    className="flex items-center gap-2 text-xs cursor-pointer rounded-lg px-2 py-1.5 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    <span>Delete Conversation</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Direct Trash Can Delete Icon */}
              <Button
                variant="ghost"
                size="icon-sm"
                className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-500"
                aria-label="Delete conversation"
                onClick={() => remove.mutate(thread.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Authenticated User Profile Card with UserAvatarMenu */}
      <div className="border-t border-sidebar-border p-2 space-y-1 bg-sidebar/60">
        <div className="flex items-center gap-2.5 p-2 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-xs">
          <UserAvatarMenu userAvatar={userAvatar} userEmail={userEmail} className="h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-semibold leading-tight text-foreground">
                {userEmail ? userEmail.split("@")[0] : "Researcher"}
              </p>
              {isPremium ? (
                <Badge className="bg-amber-500 text-black text-[8px] px-1 py-0 h-3 font-extrabold shrink-0">
                  PRO
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-[10px] text-muted-foreground">{userEmail || "Signed in"}</p>
          </div>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 opacity-80" />
        </div>

        <Link to="/api-keys" className="block">
          <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-xs h-7 px-2">
            <Key className="h-3.5 w-3.5 text-primary" />
            API Keys & Models
          </Button>
        </Link>
        <Link to="/settings" className="block">
          <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-xs h-7 px-2">
            <Settings className="h-3.5 w-3.5" />
            General Settings
          </Button>
        </Link>
      </div>

      {/* Restart Conversation Confirmation Modal */}
      {restartTargetThread && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl border border-amber-500/40 bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-foreground">Restart Conversation</h3>
                <p className="text-xs text-muted-foreground">
                  Are you sure you want to restart this conversation? All messages will be cleared.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRestartTargetThread(null)} className="text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handleRestartConversation(restartTargetThread.id)}
                className="bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs"
              >
                Restart Chat
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Settings Modal */}
      {settingsTargetThread && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" />
                <h3 className="font-display text-base font-bold text-foreground">Chat Settings</h3>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setSettingsTargetThread(null)} className="h-7 w-7">
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <p className="font-semibold text-foreground">Conversation Title</p>
                <p className="p-2 rounded-lg border border-border bg-muted/40 font-mono text-muted-foreground">
                  {settingsTargetThread.title || "Untitled Chat"}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-foreground">Active AI Model</p>
                <select
                  value={threadModel}
                  onChange={(e) => {
                    setThreadModel(e.target.value);
                    localStorage.setItem("hf_model", e.target.value);
                    toast.success(`Model switched to ${e.target.value}`);
                  }}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast)</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep Research)</option>
                  <option value="Qwen/Qwen2.5-Coder-32B-Instruct">Qwen 2.5 Coder 32B</option>
                  <option value="Qwen/Qwen2.5-72B-Instruct">Qwen 2.5 72B (PRO)</option>
                </select>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportChat(settingsTargetThread)}
                  className="w-full justify-center gap-2 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5 text-primary" /> Export Chat as JSON
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={() => setSettingsTargetThread(null)} className="text-xs font-bold px-4">
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

