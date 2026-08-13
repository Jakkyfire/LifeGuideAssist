import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PanelLeftOpen, Settings, Crown, User } from "lucide-react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatWindow } from "@/components/chat/chat-window";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatarMenu } from "@/components/user-avatar-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { getThreadMessages } from "@/lib/threads.functions";

export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  loader: async ({ params }) => {
    try {
      return await getThreadMessages({ data: { threadId: params.threadId } });
    } catch (e) {
      console.warn("Failed to load thread messages from server function:", e?.message || e);
      return { thread: null, messages: [] };
    }
  },
  head: () => ({
    meta: [
      { title: "Conversation — Resource Bot" },
      {
        name: "description",
        content:
          "Chat with Resource Bot: live maps, web previews and household collection lookups side by side.",
      },
      { property: "og:title", content: "Conversation — Resource Bot" },
      {
        property: "og:description",
        content: "Agentic research with maps, web previews and collection lookups.",
      },
    ],
  }),
  component: ChatThreadPage,
});

function ChatThreadPage() {
  const { threadId } = Route.useParams();
  const data = Route.useLoaderData();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [userAvatar, setUserAvatar] = useState("");

  useEffect(() => {
    if (isMobile) setSidebarOpen(false);

    const checkState = () => {
      setIsPremium(localStorage.getItem("is_premium") === "true");
      setUserAvatar(localStorage.getItem("user_custom_avatar") || "");
    };
    checkState();
    window.addEventListener("storage", checkState);
    return () => window.removeEventListener("storage", checkState);
  }, [isMobile]);

  const sidebarVisible = sidebarOpen;
  const messageList = Array.isArray(data?.messages) ? data.messages : [];
  const initialMessages = (() => {
    if (messageList.length > 0) {
      return messageList.map((message) => ({
        id: message.id,
        role: message.role,
        parts: typeof message.partsJson === "string" ? JSON.parse(message.partsJson) : (message.parts || []),
      }));
    }
    try {
      const cached = localStorage.getItem(`chat_history_${threadId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Could not load local cached chat history:", e);
    }
    return [];
  })();

  return (
    <div className="app-backdrop flex h-screen w-full overflow-hidden">
      <AnimatePresence mode="wait">
        {sidebarVisible && (
          isMobile ? (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm"
                onClick={() => setSidebarOpen(false)}
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="fixed inset-y-0 left-0 z-50 h-full"
              >
                <ChatSidebar activeThreadId={threadId} onClose={() => setSidebarOpen(false)} />
              </motion.div>
            </>
          ) : (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="h-full overflow-hidden shrink-0"
            >
              <ChatSidebar activeThreadId={threadId} onClose={() => setSidebarOpen(false)} />
            </motion.div>
          )
        )}
      </AnimatePresence>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border/60 px-4 sm:px-6 py-3.5 bg-background/80 backdrop-blur-md sticky top-0 z-30 h-14 shrink-0 transition-all duration-200">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {!sidebarVisible ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Show sidebar"
                onClick={() => setSidebarOpen(true)}
                className="h-8 w-8 shrink-0"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            ) : null}
            <div className="min-w-0 flex-1 flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-display text-xs sm:text-sm font-semibold">{data.thread.title}</p>
                  {isPremium && (
                    <Badge className="bg-gradient-to-r from-amber-400 via-amber-500 to-amber-700 text-black border border-amber-300/40 text-[9px] font-extrabold px-1.5 py-0 h-3.5 shrink-0 shadow-[0_0_8px_rgba(212,175,55,0.3)]">
                      <Crown className="h-2.5 w-2.5 mr-0.5 fill-black" /> PRO
                    </Badge>
                  )}
                </div>
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground truncate">
                  Resource Bot · maps, web, collections
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Top Bar Settings Icon */}
            <Button
              variant="ghost"
              size="icon-sm"
              title="Settings & Preferences"
              onClick={() => navigate({ to: "/settings" })}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-full"
            >
              <Settings className="h-4 w-4" />
            </Button>

            {/* Custom User Profile Avatar Menu */}
            <UserAvatarMenu userAvatar={userAvatar} className="h-8 w-8" />

            <ThemeToggle />
          </div>
        </header>

        <div className="min-h-0 flex-1">
          <ChatWindow key={threadId} threadId={threadId} initialMessages={initialMessages} />
        </div>
      </main>
    </div>
  );
}
