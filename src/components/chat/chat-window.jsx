import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  Compass,
  Locate,
  MapPin,
  Pencil,
  Recycle,
  Search,
  Globe,
  Paperclip,
  X,
  FileText,
  PhoneCall,
  Mic,
  Clock,
  Sparkles,
  Crown,
  Radio,
  Square,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Eye,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/resource-bot-logo.png";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PreviewPanel } from "@/components/chat/preview-panel";
import { TypingText } from "@/components/chat/typing-text";
import { ResourceCards, extractLinks } from "@/components/chat/resource-cards";
import { BinSchedule } from "@/components/chat/bin-schedule";
import { VoiceCallOverlay } from "@/components/chat/voice-call-overlay";

import { supabase } from "@/integrations/supabase/client";

const QUICK_ACTIONS = [
  { icon: MapPin, label: "Map a place", prompt: "Show me a map of Bristol city centre." },
  {
    icon: Recycle,
    label: "Bin collections",
    prompt: "When are the bin collections for postcode BS1 5TR?",
  },
  {
    icon: Search,
    label: "Research a topic",
    prompt: "Find the latest guidance on home recycling rules in the UK.",
  },
];

export function ChatWindow({ threadId, initialMessages }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState({ kind: "none" });
  const [dismissed, setDismissed] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [isVoiceCallOpen, setIsVoiceCallOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [userCustomAvatar, setUserCustomAvatar] = useState("");
  const [panelWidth, setPanelWidth] = useState(416); // Default 26rem (416px)
  const [isDraggingPanel, setIsDraggingPanel] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleMouseDownResize = (e) => {
    e.preventDefault();
    setIsDraggingPanel(true);
    const startX = e.clientX;
    const startWidth = panelWidth;

    const handleMouseMove = (moveEvent) => {
      const deltaX = startX - moveEvent.clientX; // dragging left expands panel width
      const minWidth = 300;
      const maxWidth = Math.min(850, window.innerWidth - 350);
      const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + deltaX));
      setPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDraggingPanel(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  useEffect(() => {
    setEditingId(null);
    setEditDraft("");
  }, [threadId]);

  useEffect(() => {
    const checkPremAndAvatar = () => {
      setIsPremium(localStorage.getItem("is_premium") === "true");
      setUserCustomAvatar(localStorage.getItem("user_custom_avatar") || "");
    };
    checkPremAndAvatar();
    window.addEventListener("storage", checkPremAndAvatar);
    return () => window.removeEventListener("storage", checkPremAndAvatar);
  }, []);

  const handleFinishCallLog = (summaryCard) => {
    let summaryText = `🎙️ **Resource Bot Voice Call Summary** (${summaryCard.duration})\n\n`;
    summaryText += `**Call Duration:** ${summaryCard.duration} · **Total Exchanges:** ${summaryCard.transcriptCount}\n\n`;

    if (summaryCard.logs && summaryCard.logs.length > 0) {
      summaryText += summaryCard.logs
        .map(
          (log) =>
            `**${log.role === "user" ? "You" : "Resource Bot"}** (${log.timestamp}):\n${log.text}`,
        )
        .join("\n\n");
    } else {
      summaryText += "_No spoken transcript exchanges were recorded during this session._";
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `call-log-${Date.now()}`,
        role: "assistant",
        parts: [{ type: "text", text: summaryText }],
      },
    ]);
  };

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: async ({ messages }) => {
          const { data } = await supabase.auth.getSession();
          const isPremium = localStorage.getItem("is_premium") === "true";
          const savedKey =
            localStorage.getItem("hf_api_key") || localStorage.getItem("gemini_api_key") || "";
          const backupKey1 = localStorage.getItem("gemini_backup_key_1") || "";
          const backupKey2 = localStorage.getItem("gemini_backup_key_2") || "";
          const backupKeys = [backupKey1, backupKey2].filter((k) => k && k.trim());
          let savedModel = localStorage.getItem("hf_model") || "Qwen/Qwen2.5-Coder-32B-Instruct";

          // If not PRO, restrict 70B flagship models or custom models to standard 32B model
          if (!isPremium && (savedModel.includes("70B") || savedModel.includes("72B"))) {
            savedModel = "Qwen/Qwen2.5-Coder-32B-Instruct";
          }

          const headers = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.session?.access_token ?? ""}`,
          };
          if (savedKey) headers["x-hf-api-key"] = savedKey;
          if (backupKeys.length > 0) headers["x-backup-api-keys"] = JSON.stringify(backupKeys);
          if (savedModel) headers["x-hf-model"] = savedModel;

          return {
            headers,
            body: {
              messages,
              threadId,
              hfApiKey: savedKey || undefined,
              backupKeys: backupKeys.length > 0 ? backupKeys : undefined,
              hfModel: savedModel || undefined,
            },
          };
        },
      }),
    [threadId],
  );

  const { messages, sendMessage, setMessages, status, stop, reload } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onError: (error) => toast.error(error.message || "The assistant hit an error"),
  });

  const [wasStopped, setWasStopped] = useState(false);
  const [feedbackState, setFeedbackState] = useState({});
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const prevStatusRef = useRef(status);

  useEffect(() => {
    if (!ttsEnabled && typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [ttsEnabled]);

  useEffect(() => {
    if (ttsEnabled && prevStatusRef.current === "streaming" && status === "ready") {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.role === "assistant") {
        const text = lastMsg.parts
          .map((p) => (p.type === "text" ? String(p.text ?? "") : ""))
          .join(" ")
          .trim();
        if (text && typeof window !== "undefined" && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text.slice(0, 800));
          utterance.rate = 1.0;
          window.speechSynthesis.speak(utterance);
        }
      }
    }
    prevStatusRef.current = status;
  }, [status, ttsEnabled, messages]);

  const handleStop = () => {
    stop();
    setWasStopped(true);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    toast.info("Generation stopped by user");
  };

  const handleFeedback = (msgId, rating) => {
    setFeedbackState((prev) => {
      const current = prev[msgId];
      const next = current === rating ? null : rating;
      if (next === "up") toast.success("Rated response as helpful 👍");
      else if (next === "down") toast.info("Feedback saved 👎");
      return { ...prev, [msgId]: next };
    });
  };

  const handleRegenerate = (msgId) => {
    if (isBusy) return;
    setWasStopped(false);
    const msgIndex = messages.findIndex((m) => m.id === msgId);
    if (msgIndex < 0) {
      void reload();
      return;
    }
    let userMsgText = "";
    let sliceIndex = msgIndex;
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === "user") {
        sliceIndex = i;
        userMsgText = (messages[i].parts || [])
          .map((p) => (p.type === "text" ? String(p.text ?? "") : ""))
          .join(" ")
          .trim();
        break;
      }
    }
    if (userMsgText) {
      setMessages(messages.slice(0, sliceIndex));
      void sendMessage({ text: userMsgText });
    } else {
      void reload();
    }
    toast.info("Regenerating response...");
  };

  const isBusy = status === "submitted" || status === "streaming";

  // Automatically persist chat history and thread metadata index after every message exchange
  useEffect(() => {
    if (threadId && Array.isArray(messages) && messages.length > 0) {
      try {
        localStorage.setItem(`chat_history_${threadId}`, JSON.stringify(messages));

        const userMsg = messages.find((m) => m.role === "user");
        let firstText = "";
        if (userMsg) {
          if (Array.isArray(userMsg.parts)) {
            firstText = userMsg.parts
              .map((p) => (p.type === "text" ? String(p.text ?? "") : ""))
              .join(" ")
              .trim();
          } else if (typeof userMsg.content === "string") {
            firstText = userMsg.content.trim();
          }
        }
        const title = firstText ? firstText.slice(0, 60) : "New conversation";

        let existing = [];
        try {
          existing = JSON.parse(localStorage.getItem("chat_threads_index") || "[]");
        } catch {
          existing = [];
        }

        const threadIdx = existing.findIndex((t) => t && t.id === threadId);
        const updatedThread = {
          id: threadId,
          title: title,
          updated_at: new Date().toISOString(),
        };

        if (threadIdx >= 0) {
          existing[threadIdx] = { ...existing[threadIdx], ...updatedThread };
        } else {
          existing.unshift(updatedThread);
        }

        localStorage.setItem("chat_threads_index", JSON.stringify(existing));
        window.dispatchEvent(new Event("chat_updated"));
      } catch (err) {
        console.warn("Could not save chat history to local storage:", err);
      }
    }
  }, [threadId, messages]);

  useEffect(() => {
    if (!isBusy) textareaRef.current?.focus();
  }, [isBusy, threadId]);

  const lastUserId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === "user") return messages[i].id;
    }
    return null;
  }, [messages]);

  function resendEdited(messageId, text) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    setWasStopped(false);
    const index = messages.findIndex((message) => message.id === messageId);
    if (index >= 0) setMessages(messages.slice(0, index));
    setEditingId(null);
    void sendMessage({ text: trimmed });
  }

  useEffect(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (!message) continue;
      const parts = [...(message.parts ?? [])].reverse();
      for (const part of parts) {
        if (!part.type?.startsWith("tool-") || part.state !== "output-available") continue;
        const key = part.toolCallId ?? `${i}-${part.type}`;
        if (dismissed === key) return;
        const next = toPreview(part);
        if (next) {
          setPreview((prev) => {
            if (
              prev.kind === next.kind &&
              prev.label === next.label &&
              prev.url === next.url &&
              prev.postcode === next.postcode &&
              prev.lat === next.lat &&
              prev.lon === next.lon
            ) {
              return prev;
            }
            return next;
          });
          return;
        }
      }
    }
  }, [messages, dismissed]);

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const currentCount = attachedFiles.length;
    const newTotal = currentCount + files.length;

    // Free users can upload up to 5 files; PRO users can upload unlimited files
    if (!isPremium && newTotal > 5) {
      toast.error(`Free tier limit: 5 files max (you currently have ${currentCount}). Upgrade to PRO for unlimited uploads!`, {
        action: {
          label: "Upgrade to PRO",
          onClick: () => navigate({ to: "/premium" }),
        },
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    files.forEach((file) => {
      const reader = new FileReader();
      if (file.type.startsWith("image/")) {
        setAttachedFiles((prev) => [
          ...prev,
          { name: file.name, size: file.size, type: file.type, isImage: true },
        ]);
      } else {
        reader.onload = (event) => {
          setAttachedFiles((prev) => [
            ...prev,
            {
              name: file.name,
              size: file.size,
              type: file.type,
              content: event.target.result,
            },
          ]);
        };
        reader.readAsText(file);
      }
    });

    toast.success(`Attached ${files.length} file(s) (${isPremium ? "PRO Unlimited" : `${newTotal}/5 Free Limit`})`);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (index) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  function submit(text) {
    const userKey =
      localStorage.getItem("hf_api_key") ||
      localStorage.getItem("gemini_api_key") ||
      localStorage.getItem("gemini_backup_key_1") ||
      localStorage.getItem("gemini_backup_key_2") ||
      "";
    if (!userKey.trim()) {
      toast.error("API Key required: Please input your custom Hugging Face or Gemini API key in Settings to send messages.", {
        action: {
          label: "Configure Key",
          onClick: () => navigate({ to: "/settings" }),
        },
      });
      return;
    }

    let finalPrompt = text.trim();
    if (attachedFiles.length > 0) {
      const fileContexts = attachedFiles
        .map((f) => {
          if (f.content) return `\n\n--- Attachment: ${f.name} ---\n${f.content}`;
          return `\n\n--- Attached Image File: ${f.name} ---`;
        })
        .join("");
      finalPrompt += fileContexts;
      setAttachedFiles([]);
    }

    if (!finalPrompt || isBusy) return;
    setWasStopped(false);
    void sendMessage({ text: finalPrompt });
  }

  async function useMyLocation() {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    toast.info("Requesting location access from browser...");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          );
          const json = await res.json();
          const place = json.address?.postcode ?? json.display_name;
          submit(
            place
              ? `I'm at ${place}. Show me a map and my bin collection dates.`
              : `I'm at ${latitude.toFixed(5)}, ${longitude.toFixed(5)}. Show me a map of that spot.`,
          );
        } catch {
          submit(
            `I'm at ${latitude.toFixed(5)}, ${longitude.toFixed(5)}. Show me a map of that spot.`,
          );
        }
      },
      (err) => {
        console.warn("Location permission error:", err);
        toast.error("Location permission denied. Please allow location access in your browser address bar.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }
  const showPanel = preview.kind !== "none";
  const isEmpty = messages.length === 0;
  const lastMessage = messages[messages.length - 1];
  const activeSuggestionChips = useMemo(() => {
    if (!messages || messages.length === 0) {
      return [
        { icon: MapPin, label: "Map local area", prompt: "Show me an interactive map of my local area" },
        { icon: Recycle, label: "Bin collection", prompt: "When are my household waste and recycling collection dates?" },
        { icon: Globe, label: "Live web search", prompt: "Search the web for latest research on AI models" },
        { icon: FileText, label: "File analytics", prompt: "How do I upload and extract insights from attached files?" },
      ].slice(0, 4);
    }

    const lastMsg = messages[messages.length - 1];
    const lastText = (lastMsg?.parts || [])
      .map((p) => (p.type === "text" ? String(p.text ?? "") : ""))
      .join(" ")
      .toLowerCase();

    if (
      lastText.includes("code") ||
      lastText.includes("function") ||
      lastText.includes("react") ||
      lastText.includes("javascript") ||
      lastText.includes("html")
    ) {
      return [
        { icon: Sparkles, label: "Explain code", prompt: "Can you explain how this code works step by step?" },
        { icon: FileText, label: "Add unit tests", prompt: "Write comprehensive unit tests for this code logic." },
        { icon: Pencil, label: "Refactor code", prompt: "How can we refactor or optimize this code snippet?" },
        { icon: Globe, label: "Search docs", prompt: "Find official documentation and best practices for this." },
      ].slice(0, 4);
    }

    if (
      lastText.includes("postcode") ||
      lastText.includes("bin") ||
      lastText.includes("collection") ||
      lastText.includes("waste") ||
      lastText.includes("recycle")
    ) {
      return [
        { icon: Recycle, label: "Recycling rules", prompt: "What items can go in the recycling bin vs general waste?" },
        { icon: MapPin, label: "Map area", prompt: "Show me an interactive map of this postcode." },
        { icon: Clock, label: "Set reminders", prompt: "How can I set up bin collection reminders on my phone?" },
        { icon: Globe, label: "Council site", prompt: "Find official council website guidance for waste collection." },
      ].slice(0, 4);
    }

    if (
      lastText.includes("map") ||
      lastText.includes("location") ||
      lastText.includes("place") ||
      lastText.includes("address") ||
      lastText.includes("city")
    ) {
      return [
        { icon: Compass, label: "Nearby places", prompt: "What are top recommended places to visit near here?" },
        { icon: MapPin, label: "Get directions", prompt: "How do I get to this location from Bristol city centre?" },
        { icon: Globe, label: "Local facts", prompt: "Search the web for historical facts about this area." },
        { icon: Recycle, label: "Check bins", prompt: "Check household bin collection dates for this postcode." },
      ].slice(0, 4);
    }

    return [
      { icon: Sparkles, label: "Summarize points", prompt: "Can you summarize the key takeaways from our conversation?" },
      { icon: Globe, label: "Search web", prompt: "Search the web for deeper research on this topic." },
      { icon: MapPin, label: "Map location", prompt: "Show a map related to this topic or city." },
      { icon: FileText, label: "Generate report", prompt: "Format our conversation as a clean Markdown report." },
    ].slice(0, 4);
  }, [messages]);

  const suggestionChips = (
    <div className="mb-2 flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none transition-all duration-200 ease-in-out px-0.5">
      {activeSuggestionChips.map((hint, i) => {
        const IconComp = hint.icon;
        return (
          <button
            key={i}
            type="button"
            onClick={() => submit(hint.prompt)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/50 bg-background/90 hover:bg-muted/90 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-foreground/80 hover:text-foreground transition-all duration-150 cursor-pointer shadow-2xs truncate max-w-[200px]"
          >
            <IconComp className="h-3 w-3 text-primary shrink-0" />
            <span className="truncate">{hint.label}</span>
          </button>
        );
      })}
    </div>
  );

  const composer = (
    <motion.div
      layout
      layoutId="chat-input-composer"
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      style={{ transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), position 0.4s ease" }}
      className="space-y-1.5 w-full"
    >
      {messages.length > 0 ? suggestionChips : null}

      {attachedFiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 py-0.5">
          {attachedFiles.map((file, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-0.5 text-xs text-foreground shadow-2xs transition-all duration-150 max-w-[180px]"
            >
              <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => removeAttachment(idx)}
                className="ml-0.5 text-muted-foreground hover:text-foreground shrink-0"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <Badge className="text-[10px] bg-muted text-muted-foreground border border-border">
            {isPremium ? `${attachedFiles.length} files (PRO Unlimited)` : `${attachedFiles.length}/5 files (Free Limit)`}
          </Badge>
        </div>
      )}

      <PromptInput
        className="group/input rounded-[15px] border border-border bg-card shadow-sm transition-all duration-200 ease-in-out focus-within:border-primary/50"
        onSubmit={(message) => {
          submit(message.text ?? "");
        }}
      >
        <PromptInputTextarea
          ref={textareaRef}
          autoFocus
          placeholder="Ask Resource Bot to map, search, check collections or analyze attached files..."
          className="py-1.5 text-xs sm:text-sm"
        />
        <PromptInputFooter className="justify-between px-2 py-1 gap-1 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden opacity-100">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              className="hidden"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Add files"
              className="group/iconbtn h-7 px-2 gap-1 text-xs text-muted-foreground hover:text-foreground shrink-0 rounded-lg transition-all"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-0 opacity-0 group-hover/iconbtn:max-w-xs group-hover/iconbtn:opacity-100 transition-all duration-200 overflow-hidden whitespace-nowrap text-xs font-medium">
                Add files
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Voice Session (Upcoming Feature)"
              className="group/iconbtn h-7 px-2 gap-1 text-xs text-muted-foreground hover:text-foreground shrink-0 rounded-lg transition-all"
              onClick={() => {
                toast.info("🎙️ Voice Session is an upcoming feature! Real-time hands-free audio streaming coming soon.", {
                  icon: "✨",
                });
              }}
            >
              <PhoneCall className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="max-w-0 opacity-0 group-hover/iconbtn:max-w-xs group-hover/iconbtn:opacity-100 transition-all duration-200 overflow-hidden whitespace-nowrap text-xs font-medium">
                Voice Session
              </span>
              <Badge variant="outline" className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 px-1.5 py-0 h-4 font-semibold shrink-0">
                Upcoming
              </Badge>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Use my location"
              className="group/iconbtn h-7 px-2 gap-1 text-xs text-muted-foreground shrink-0 rounded-lg transition-all"
              onClick={useMyLocation}
            >
              <Locate className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-0 opacity-0 group-hover/iconbtn:max-w-xs group-hover/iconbtn:opacity-100 transition-all duration-200 overflow-hidden whitespace-nowrap text-xs font-medium">
                Use my location
              </span>
            </Button>

            <div
              title="Resource Bot capabilities: maps, web, collections, files"
              className="group/iconbtn hidden items-center gap-1 text-[11px] text-muted-foreground lg:flex truncate min-w-0 ml-1 cursor-default"
            >
              <Compass className="h-3.5 w-3.5 text-tool shrink-0" />
              <span className="max-w-0 opacity-0 group-hover/iconbtn:max-w-xs group-hover/iconbtn:opacity-100 transition-all duration-200 overflow-hidden whitespace-nowrap text-[11px]">
                maps · web · collections · files
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 z-10">
            {/* Text-to-Speech (TTS) Toggle Button on the Right */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title={
                ttsEnabled
                  ? "Text-to-Speech Enabled (Click to Mute)"
                  : "Text-to-Speech Disabled (Click to Enable)"
              }
              onClick={() => {
                const nextState = !ttsEnabled;
                setTtsEnabled(nextState);
                if (!nextState) {
                  if (typeof window !== "undefined" && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                  }
                  toast.info("Text-to-Speech disabled");
                } else {
                  toast.success("Text-to-Speech enabled — bot responses will be read aloud");
                }
              }}
              className={`h-8 px-2.5 gap-1.5 border border-border/80 bg-transparent text-foreground hover:bg-muted/50 rounded-lg text-xs font-medium shrink-0 transition-all ${
                ttsEnabled ? "border-primary/60 text-primary bg-primary/10 shadow-2xs" : ""
              }`}
            >
              {ttsEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-primary animate-pulse" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span className="hidden sm:inline text-xs font-medium">TTS</span>
            </Button>

            <PromptInputSubmit status={status} onStop={handleStop} className="shrink-0 z-10" />
          </div>
        </PromptInputFooter>
      </PromptInput>
    </motion.div>
  );
  return (
    <div className="flex h-full min-h-0 gap-3 p-2 sm:p-3 bg-transparent transition-all duration-200 ease-in-out">
      <div className="flex min-w-0 flex-1 flex-col bg-transparent">
        {isEmpty ? (
          /* Fresh conversation: composer sits up top, intro copy below it. */
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-1 py-4 transition-all duration-200 ease-in-out">
            <div className="text-center">
              <img
                src={logo}
                alt="Resource Bot"
                width={56}
                height={56}
                className="mx-auto h-14 w-14 opacity-95"
              />
              <h1 className="mt-3 font-display text-xl font-semibold sm:text-2xl truncate">
                What are we looking into?
              </h1>
            </div>

            {composer}

            <div className="text-center">
              <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-muted-foreground">
                I can map places, pull up live web pages and check household collection dates —
                results open in the panel beside the chat.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {QUICK_ACTIONS.map((action) => (
                  <Button
                    key={action.label}
                    variant="secondary"
                    size="sm"
                    className="h-7 gap-1.5 rounded-full text-xs"
                    onClick={() => submit(action.prompt)}
                  >
                    <action.icon className="h-3.5 w-3.5 text-tool" />
                    <span className="truncate">{action.label}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <Conversation className="min-h-0 flex-1 bg-transparent transition-all duration-200 ease-in-out">
              <ConversationContent className="mx-auto w-full max-w-2xl sm:max-w-3xl bg-transparent transition-all duration-200 ease-in-out px-1">
                {messages.map((message, msgIdx) => {
                  const messageText = message.parts
                    .map((part) => (part.type === "text" ? String(part.text ?? "") : ""))
                    .join("\n");
                  const isCallSummary =
                    messageText.includes("Resource Bot Voice Call") ||
                    messageText.includes("Voice Call Session Log") ||
                    messageText.startsWith("🎙️");
                  const links = message.role === "assistant" ? extractLinks(messageText) : [];
                  const editable = message.role === "user" && message.id === lastUserId && !isBusy;

                  if (isCallSummary) {
                    return (
                      <div
                        className="my-2.5 w-full overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 shadow-xs dark:bg-emerald-950/20"
                        key={message.id ? `${message.id}-${msgIdx}` : `msg-${msgIdx}`}
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-emerald-500/20 pb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-500 shrink-0" />
                            <span className="font-display text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                              🎙️ Resource Bot Voice Call Summary
                            </span>
                          </div>
                          <Badge className="border border-emerald-500/20 bg-emerald-500/10 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                            Voice Session
                          </Badge>
                        </div>
                        <div className="prose max-w-none text-xs leading-relaxed dark:prose-invert sm:text-sm">
                          <MessageResponse>{messageText}</MessageResponse>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      className={`group relative flex flex-col my-1 transition-all duration-200 ease-in-out max-w-full ${
                        message.role === "assistant" ? "items-start" : "items-end"
                      }`}
                      key={message.id ? `${message.id}-${msgIdx}` : `msg-${msgIdx}`}
                    >
                      <Message from={message.role}>
                        <MessageContent
                          className={
                            message.role === "assistant"
                              ? "bg-transparent px-0 text-foreground"
                              : "bg-primary text-primary-foreground rounded-2xl px-3.5 py-2 shadow-xs font-sans text-xs sm:text-sm"
                          }
                        >
                          {editingId === message.id ? (
                            <div className="flex items-center gap-2 py-0.5 text-xs text-primary-foreground/90 font-medium">
                              <Pencil className="h-3.5 w-3.5 animate-pulse shrink-0" />
                              <span className="truncate">Editing this message in bottom bar...</span>
                            </div>
                          ) : (
                            message.parts.map((part, index) => {
                              if (part.type === "text") {
                                if (message.role === "user") {
                                  return (
                                    <p
                                      key={`user-text-${index}`}
                                      className="whitespace-pre-wrap leading-relaxed font-sans"
                                    >
                                      {String(part.text ?? "")}
                                    </p>
                                  );
                                }
                                const streaming =
                                  status === "streaming" &&
                                  message.role === "assistant" &&
                                  message.id === lastMessage?.id;
                                return (
                                  <TypingText
                                    key={`text-${index}`}
                                    streaming={streaming}
                                    text={String(part.text ?? "")}
                                  />
                                );
                              }
                              if (
                                part.type === "tool-bin_collections" &&
                                part.state === "output-available" &&
                                part.output
                              ) {
                                return (
                                  <BinSchedule
                                    key={
                                      part.toolCallId
                                        ? `bin-${part.toolCallId}-${index}`
                                        : `bin-${index}`
                                    }
                                    data={part.output}
                                  />
                                );
                              }
                              if (part.type.startsWith("tool-")) {
                                return (
                                  <Tool
                                    defaultOpen={false}
                                    key={
                                      part.toolCallId
                                        ? `tool-${part.toolCallId}-${index}`
                                        : `tool-${index}`
                                    }
                                  >
                                    <ToolHeader
                                      type={part.type}
                                      state={part.state}
                                      title={toolTitle(part.type)}
                                    />
                                    <ToolContent>
                                      <ToolInput input={part.input} />
                                      <ToolOutput
                                        output={
                                          part.output ? (
                                            <pre className="whitespace-pre-wrap font-mono text-xs">
                                              {JSON.stringify(part.output, null, 2)}
                                            </pre>
                                          ) : undefined
                                        }
                                        errorText={part.errorText}
                                      />
                                    </ToolContent>
                                  </Tool>
                                );
                              }
                              return null;
                            })
                          )}
                          {links.length > 0 ? <ResourceCards links={links} /> : null}
                        </MessageContent>
                      </Message>

                      {message.role === "assistant" && message.parts.length > 0 && !isBusy && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1 transition-opacity duration-200">
                          {messageText.includes("```") || messageText.length > 300 ? (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                title="Preview formatted output block"
                                className="h-6 px-2 gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-[5px] transition-colors"
                                onClick={() => {
                                  setPreview({
                                    kind: "text",
                                    title: "Output Block Preview",
                                    content: messageText,
                                  });
                                }}
                              >
                                <Eye className="h-3 w-3 text-primary shrink-0" />
                                <span>Preview Block</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                title="Download output block"
                                className="h-6 px-2 gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-[5px] transition-colors"
                                onClick={() => {
                                  const dataStr = "data:text/markdown;charset=utf-8," + encodeURIComponent(messageText);
                                  const downloadAnchor = document.createElement("a");
                                  downloadAnchor.setAttribute("href", dataStr);
                                  downloadAnchor.setAttribute("download", "code-output.md");
                                  document.body.appendChild(downloadAnchor);
                                  downloadAnchor.click();
                                  downloadAnchor.remove();
                                  toast.success("Downloaded code output as file!");
                                }}
                              >
                                <Download className="h-3 w-3 shrink-0" />
                                <span>Download</span>
                              </Button>
                            </>
                          ) : null}
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="Copy response to clipboard"
                            className="h-6 px-2 gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-[5px] transition-colors"
                            onClick={() => {
                              navigator.clipboard.writeText(messageText);
                              toast.success("Copied to clipboard");
                            }}
                          >
                            <Copy className="h-3 w-3 shrink-0" />
                            <span>Copy</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="Retry / Regenerate response"
                            className="h-6 px-2 gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-[5px] transition-colors"
                            onClick={() => handleRegenerate(message.id)}
                          >
                            <RotateCcw className="h-3 w-3 text-primary shrink-0" />
                            <span>Retry</span>
                          </Button>
                          <div className="h-3 w-px bg-border/60 mx-0.5" />
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="Helpful response"
                            className={`h-6 w-6 p-0 rounded-[5px] transition-colors ${
                              feedbackState[message.id] === "up"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                            }`}
                            onClick={() => handleFeedback(message.id, "up")}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="Needs improvement"
                            className={`h-6 w-6 p-0 rounded-[5px] transition-colors ${
                              feedbackState[message.id] === "down"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                            }`}
                            onClick={() => handleFeedback(message.id, "down")}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </Button>
                        </div>
                      )}

                      {editable && editingId !== message.id ? (
                        <div className="mt-0.5 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 gap-1 px-1.5 text-[10px] text-muted-foreground hover:text-foreground rounded-full"
                            onClick={() => {
                              setEditDraft(messageText);
                              setEditingId(message.id);
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                {status === "submitted" ? (
                  <div className="px-2 py-2">
                    <Shimmer>Thinking…</Shimmer>
                  </div>
                ) : null}

                {wasStopped && (
                  <div className="mx-auto my-3 flex items-center justify-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 max-w-fit shadow-2xs animate-in fade-in zoom-in-95">
                    <Square className="h-3 w-3 fill-amber-500/80 shrink-0" />
                    <span>Generation was stopped by the user</span>
                  </div>
                )}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>

            <div className="mx-auto w-full max-w-2xl sm:max-w-3xl pt-2">
              {editingId ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="rounded-3xl border border-primary/30 bg-card p-3 shadow-lg space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1 text-xs font-semibold text-primary">
                    <div className="flex items-center gap-1.5">
                      <Pencil className="h-3.5 w-3.5 text-primary" />
                      <span>Editing Message</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setEditingId(null)}
                    >
                      <X className="h-3.5 w-3.5 mr-1" />
                      Cancel
                    </Button>
                  </div>

                  <textarea
                    className="min-h-[84px] w-full resize-none rounded-2xl bg-background border border-border/80 p-3 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    value={editDraft}
                    autoFocus
                    placeholder="Edit your message..."
                    onChange={(event) => setEditDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        resendEdited(editingId, editDraft);
                      }
                      if (event.key === "Escape") setEditingId(null);
                    }}
                  />

                  <div className="flex items-center justify-between px-1 pt-0.5">
                    <span className="text-[11px] text-muted-foreground hidden sm:inline">
                      Press <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Enter</kbd> to resend, <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Esc</kbd> to cancel
                    </span>
                    <div className="flex items-center gap-2 ml-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs rounded-full px-3"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-semibold rounded-full px-4"
                        onClick={() => resendEdited(editingId, editDraft)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Save & Resend
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                composer
              )}
            </div>
          </>
        )}
      </div>

      {showPanel ? (
        <>
          {/* Desktop Resizable Preview Panel */}
          <div
            className="relative hidden shrink-0 lg:flex h-full pl-2"
            style={{ width: `${panelWidth}px` }}
          >
            {/* Resizable Left Drag Handle */}
            <div
              onMouseDown={handleMouseDownResize}
              className={`absolute -left-1.5 top-0 bottom-0 z-30 w-4 cursor-col-resize group flex items-center justify-center select-none ${
                isDraggingPanel ? "opacity-100" : "opacity-0 hover:opacity-100"
              } transition-opacity`}
              title="Drag to resize panel"
            >
              <div className="h-14 w-1.5 rounded-full bg-primary/40 group-hover:bg-primary group-active:bg-primary transition-colors shadow-sm" />
            </div>

            <div className="h-full w-full">
              <PreviewPanel
                preview={preview}
                isResizing={isDraggingPanel}
                onClose={() => {
                  setDismissed(latestToolKey(messages));
                  setPreview({ kind: "none" });
                }}
              />
            </div>
          </div>

          {/* Mobile & Tablet Preview Drawer/Modal */}
          <div className="fixed inset-x-0 bottom-0 top-14 z-50 flex flex-col bg-background/95 backdrop-blur-xl p-3 lg:hidden border-t border-border shadow-2xl">
            <div className="flex-1 overflow-hidden">
              <PreviewPanel
                preview={preview}
                onClose={() => {
                  setDismissed(latestToolKey(messages));
                  setPreview({ kind: "none" });
                }}
              />
            </div>
          </div>
        </>
      ) : null}

      {/* Voice Call Overlay */}
      <VoiceCallOverlay
        isOpen={isVoiceCallOpen}
        onClose={() => setIsVoiceCallOpen(false)}
        onFinishCallLog={handleFinishCallLog}
      />
    </div>
  );
}
function toolTitle(type) {
  const name = type.replace(/^tool-/, "");
  if (name === "show_map") return "Map lookup";
  if (name === "open_webpage") return "Web preview";
  if (name === "bin_collections") return "Collection schedule";
  return name;
}
function latestToolKey(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const parts = [...(messages[i]?.parts ?? [])].reverse();
    for (const part of parts) {
      if (part.type?.startsWith("tool-") && part.state === "output-available") {
        return part.toolCallId ?? `${i}-${part.type}`;
      }
    }
  }
  return null;
}
function toPreview(part) {
  const output = part.output;
  if (!output) return null;
  if (part.type === "tool-show_map" && output["found"]) {
    return {
      kind: "map",
      label: String(output["label"] ?? output["query"] ?? "Map"),
      lat: Number(output["lat"]),
      lon: Number(output["lon"]),
      zoom: Number(output["zoom"] ?? 15),
    };
  }
  if (part.type === "tool-open_webpage" && output["opened"]) {
    return {
      kind: "web",
      url: String(output["url"]),
      title: String(output["title"] ?? output["url"]),
    };
  }
  if (part.type === "tool-bin_collections") {
    return {
      kind: "bins",
      postcode: String(output["postcode"] ?? ""),
      data: output,
    };
  }

  return null;
}
