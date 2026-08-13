import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  PhoneOff,
  Sparkles,
  Bot,
  User,
  Radio,
  FileText,
  Clock,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function VoiceCallOverlay({ isOpen, onClose, onFinishCallLog }) {
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isBotMuted, setIsBotMuted] = useState(false);
  const [callStatus, setCallStatus] = useState("connecting"); // 'connecting' | 'listening' | 'thinking' | 'speaking'
  const [transcript, setTranscript] = useState("");
  const [liveCaption, setLiveCaption] = useState("Listening for your voice...");
  const [callDuration, setCallDuration] = useState(0);
  const [callLog, setCallLog] = useState([]); // [{ role: 'user'|'bot', text: string, timestamp: string }]
  const [manualPrompt, setManualPrompt] = useState("");

  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const isCallActive = useRef(false);
  const callStatusRef = useRef("connecting");
  const isMicMutedRef = useRef(false);
  const isBotMutedRef = useRef(false);
  const callLogRef = useRef([]);

  // Keep refs synced
  useEffect(() => {
    callStatusRef.current = callStatus;
  }, [callStatus]);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    isBotMutedRef.current = isBotMuted;
  }, [isBotMuted]);

  useEffect(() => {
    callLogRef.current = callLog;
  }, [callLog]);

  // Settings from localStorage
  const voiceName = localStorage.getItem("setting_voice_name") || "";
  const voicePitch = parseFloat(localStorage.getItem("setting_voice_pitch") || "1.0");
  const voiceRate = parseFloat(localStorage.getItem("setting_voice_rate") || "1.0");

  // Format MM:SS duration
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const updateStatus = (status) => {
    callStatusRef.current = status;
    setCallStatus(status);
  };

  // Speech Recognition Initializer
  const restartSpeechRecognition = useCallback(() => {
    if (!isCallActive.current || isMicMutedRef.current) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setLiveCaption("Speech recognition unavailable in browser. Type query below.");
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }

      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onstart = () => {
        if (callStatusRef.current !== "speaking" && callStatusRef.current !== "thinking") {
          updateStatus("listening");
          setLiveCaption("Listening for your voice... speak now.");
        }
      };

      rec.onresult = (e) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = e.resultIndex; i < e.results.length; i++) {
          const item = e.results[i];
          if (item.isFinal) {
            finalTranscript += item[0].transcript;
          } else {
            interimTranscript += item[0].transcript;
          }
        }

        if (interimTranscript) {
          setLiveCaption(`You: "${interimTranscript}"`);
        }

        if (finalTranscript.trim()) {
          setTranscript(finalTranscript.trim());
          try {
            rec.stop();
          } catch (_) {}
          processUserVoice(finalTranscript.trim());
        }
      };

      rec.onerror = (e) => {
        console.warn("Speech recognition notice:", e.error);
        if (e.error === "not-allowed") {
          setLiveCaption("Microphone blocked. Allow mic in browser settings.");
        }
      };

      rec.onend = () => {
        if (
          isCallActive.current &&
          callStatusRef.current === "listening" &&
          !isMicMutedRef.current
        ) {
          setTimeout(() => {
            if (
              isCallActive.current &&
              callStatusRef.current === "listening" &&
              !isMicMutedRef.current
            ) {
              try {
                rec.start();
              } catch (_) {}
            }
          }, 300);
        }
      };

      rec.start();
      recognitionRef.current = rec;
    } catch (err) {
      console.warn("Failed to start speech recognition:", err);
    }
  }, []);

  // Human TTS synthesis
  const speakBotResponse = useCallback((text, onComplete) => {
    if (ttsWatchdogRef.current) clearTimeout(ttsWatchdogRef.current);

    if (!("speechSynthesis" in window) || isBotMutedRef.current) {
      if (isCallActive.current) {
        updateStatus("listening");
        setLiveCaption("Listening for your voice...");
        restartSpeechRecognition();
      }
      if (onComplete) onComplete();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
    } catch (_) {}

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = voicePitch;
    utterance.rate = voiceRate;

    const voices = window.speechSynthesis.getVoices();
    if (voiceName) {
      const selected = voices.find((v) => v.name === voiceName);
      if (selected) utterance.voice = selected;
    } else {
      const humanVoice =
        voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Google") ||
              v.name.includes("Natural") ||
              v.name.includes("Samantha") ||
              v.name.includes("Jenny") ||
              v.name.includes("Guy")),
        ) || voices.find((v) => v.lang.startsWith("en"));
      if (humanVoice) utterance.voice = humanVoice;
    }

    updateStatus("speaking");
    setLiveCaption(text);

    let finished = false;
    const finishSpeech = () => {
      if (finished) return;
      finished = true;
      if (ttsWatchdogRef.current) clearTimeout(ttsWatchdogRef.current);
      if (isCallActive.current) {
        updateStatus("listening");
        setLiveCaption("Listening for your voice...");
        restartSpeechRecognition();
      }
      if (onComplete) onComplete();
    };

    // Watchdog fallback if browser SpeechSynthesis fails or locks up
    const maxSpeechDuration = Math.max(3000, text.length * 80);
    ttsWatchdogRef.current = setTimeout(() => {
      finishSpeech();
    }, maxSpeechDuration);

    utterance.onend = () => finishSpeech();
    utterance.onerror = () => finishSpeech();

    window.speechSynthesis.speak(utterance);
  }, [voiceName, voicePitch, voiceRate, restartSpeechRecognition]);

  // Query API with user spoken prompt
  const processUserVoice = useCallback(
    async (spokenText) => {
      if (!spokenText.trim() || !isCallActive.current) return;

      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const newUserMsg = { role: "user", text: spokenText, timestamp: timeStr };

      setCallLog((prev) => [...prev, newUserMsg]);
      updateStatus("thinking");
      setLiveCaption(`Processing: "${spokenText}"`);

      try {
        const savedKey =
          localStorage.getItem("hf_api_key") || localStorage.getItem("gemini_api_key") || "";
        const savedModel = localStorage.getItem("hf_model") || "Qwen/Qwen2.5-Coder-32B-Instruct";

        const formattedHistory = callLogRef.current.map((item) => ({
          role: item.role === "user" ? "user" : "assistant",
          parts: [{ type: "text", text: item.text }],
        }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadId: "voice-call-session",
            messages: [
              ...formattedHistory,
              {
                role: "user",
                parts: [
                  {
                    type: "text",
                    text: `[Voice Call Mode: Answer naturally in 1-2 brief spoken sentences suitable for text-to-speech.]\n\nUser spoken prompt: "${spokenText}"`,
                  },
                ],
              },
            ],
            hfApiKey: savedKey,
            hfModel: savedModel,
          }),
        });

        if (!res.ok) {
          const errText = await res.text();
          console.error("Voice API Error:", errText);
          throw new Error("Voice API response failed");
        }

        let fullResponse = "";
        if (res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('0:"')) {
                try {
                  const parsed = JSON.parse(trimmed.slice(2));
                  fullResponse += parsed;
                } catch (_) {}
              }
            }
          }
          if (buffer.trim().startsWith('0:"')) {
            try {
              fullResponse += JSON.parse(buffer.trim().slice(2));
            } catch (_) {}
          }
        }

        if (!fullResponse.trim()) {
          fullResponse = "I understood your query. How else can Resource Bot help you?";
        }

        const cleanText = fullResponse.replace(/[*_#`[\]()]/g, "").trim();

        const newBotMsg = {
          role: "bot",
          text: cleanText,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        setCallLog((prev) => [...prev, newBotMsg]);
        speakBotResponse(cleanText);
      } catch (err) {
        console.error("Voice process error:", err);
        const fallback = "I heard you, how can Resource Bot help you today?";
        setLiveCaption(fallback);
        speakBotResponse(fallback);
      }
    },
    [speakBotResponse],
  );

  // Start Call lifecycle - ONLY depends on [isOpen]
  useEffect(() => {
    let micStream = null;

    async function initVoiceCall() {
      if (!isOpen) return;

      isCallActive.current = true;
      updateStatus("connecting");
      setCallDuration(0);
      setCallLog([]);

      // Request explicit microphone permissions first
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      } catch (err) {
        console.warn("Microphone permission denied:", err);
        toast.error("Microphone access blocked. Please allow mic permission in your browser URL bar.", {
          duration: 5000,
        });
        setLiveCaption("Microphone access required. Please grant permission.");
      }

      // Start duration timer
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);

      // Connect chime and speak opening greeting
      setTimeout(() => {
        if (isCallActive.current) {
          toast.success("🎙️ Resource Bot Live Voice Call Connected");
          speakBotResponse("Hello! I am Resource Bot. How can I assist you today?");
        }
      }, 800);
    }

    if (isOpen) {
      initVoiceCall();
    } else {
      isCallActive.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    }

    return () => {
      isCallActive.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (micStream) {
        micStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen, restartSpeechRecognition]);

  // End Call Handler
  const handleEndCall = () => {
    isCallActive.current = false;
    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (_) {}
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();

    // Create session log summary
    const durationFormatted = formatTime(callDuration);
    const logsToSummarize = callLogRef.current.length > 0 ? callLogRef.current : callLog;
    const summaryCard = {
      title: `🎙️ Resource Bot Voice Call Session Log (${durationFormatted})`,
      duration: durationFormatted,
      transcriptCount: logsToSummarize.length,
      logs: logsToSummarize,
    };

    if (onFinishCallLog) {
      onFinishCallLog(summaryCard);
    }

    toast.info(`Call ended. Duration: ${durationFormatted}`);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-2xl"
      >
        <div className="relative flex w-full max-w-2xl flex-col rounded-3xl border border-amber-500/30 bg-[#1C1008]/95 p-6 shadow-2xl overflow-hidden text-amber-50 backdrop-blur-xl">
          {/* Soulful Gold Glow */}
          <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-amber-800/20 blur-3xl pointer-events-none" />

          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-4 relative z-10">
            <div className="flex items-center gap-2">
              <Badge className="bg-gradient-to-r from-amber-500/20 to-amber-700/30 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1.5 animate-pulse">
                <Radio className="h-3.5 w-3.5 text-amber-400" /> Resource Bot Voice Call Active
              </Badge>
              <Badge className="bg-gradient-to-r from-amber-400 via-amber-500 to-amber-700 text-black text-[10px] font-extrabold px-1.5 py-0.5">
                <Crown className="h-2.5 w-2.5 mr-0.5 fill-black" /> PRO VOICE
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-medium text-amber-200/80">
              <Clock className="h-3.5 w-3.5 text-amber-400" /> {formatTime(callDuration)}
            </div>
          </div>

          {/* Call Grid Visualizer */}
          <div className="my-6 grid grid-cols-2 gap-4 items-center justify-center relative z-10">
            {/* User Participant Card */}
            <div className="relative flex flex-col items-center justify-center p-5 rounded-2xl border border-amber-500/20 bg-black/40">
              <div className="relative">
                {callStatus === "listening" && !isMicMuted && (
                  <motion.div
                    animate={{ scale: [1, 1.25, 1], opacity: [0.3, 0.7, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute -inset-3 rounded-full bg-emerald-500/20 border border-emerald-500/50"
                  />
                )}
                <div
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all ${
                    callStatus === "listening" && !isMicMuted
                      ? "border-emerald-500 bg-emerald-500/20 text-emerald-400 shadow-lg shadow-emerald-500/20"
                      : "border-amber-500/30 bg-black/60 text-amber-300"
                  }`}
                >
                  <User className="h-8 w-8" />
                </div>
              </div>
              <p className="mt-2.5 text-xs font-bold text-amber-100">You (User)</p>
              <p className="text-[10px] text-amber-300/70">
                {isMicMuted ? "Mic Muted" : callStatus === "listening" ? "Speaking / Listening" : "Connected"}
              </p>
            </div>

            {/* Bot Participant Card */}
            <div className="relative flex flex-col items-center justify-center p-5 rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-950/40 to-black/60">
              <div className="relative">
                {callStatus === "speaking" && (
                  <motion.div
                    animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.8, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1.2 }}
                    className="absolute -inset-3 rounded-full bg-amber-500/30 border border-amber-400/60"
                  />
                )}
                <div
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all ${
                    callStatus === "speaking"
                      ? "border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_15px_rgba(212,175,55,0.4)]"
                      : callStatus === "thinking"
                        ? "border-amber-500 bg-amber-950/60 text-amber-400 animate-pulse"
                        : "border-amber-500/30 bg-black/60 text-amber-400"
                  }`}
                >
                  <Bot className="h-8 w-8" />
                </div>
              </div>
              <p className="mt-2.5 text-xs font-bold text-amber-100 flex items-center gap-1">
                Resource Bot <Sparkles className="h-3 w-3 text-amber-400" />
              </p>
              <p className="text-[10px] text-amber-300/70">
                {callStatus === "speaking"
                  ? "Bot Speaking (Human Voice)"
                  : callStatus === "thinking"
                    ? "Bot Reasoning..."
                    : "On Standby"}
              </p>
            </div>
          </div>

          {/* Live Captions / Subtitle Box */}
          <div className="mb-4 rounded-2xl border border-amber-500/30 bg-black/60 p-4 text-center backdrop-blur-md relative z-10">
            <p className="text-[10px] font-semibold text-amber-400/80 uppercase tracking-widest mb-1">
              Live Call Subtitles
            </p>
            <p className="text-xs sm:text-sm font-medium text-amber-100 italic min-h-[2.5rem] flex items-center justify-center leading-relaxed">
              "{liveCaption}"
            </p>
          </div>

          {/* Type or Speak Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualPrompt.trim()) {
                const text = manualPrompt.trim();
                setManualPrompt("");
                processUserVoice(text);
              }
            }}
            className="flex items-center gap-2 mb-4 relative z-10"
          >
            <input
              type="text"
              value={manualPrompt}
              onChange={(e) => setManualPrompt(e.target.value)}
              placeholder="Type a query or speak aloud..."
              className="flex-1 rounded-full border border-amber-500/40 bg-black/80 px-4 py-2 text-xs sm:text-sm text-amber-100 placeholder:text-amber-400/50 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-inner"
            />
            <Button
              type="submit"
              size="sm"
              className="rounded-full px-4 gap-1.5 font-bold shrink-0 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-700 text-black hover:opacity-90 shadow-[0_0_12px_rgba(212,175,55,0.3)]"
              disabled={!manualPrompt.trim() || callStatus === "thinking"}
            >
              <Send className="h-3.5 w-3.5" /> Speak Query
            </Button>
          </form>

          {/* Resource Bot Call Controls */}
          <div className="flex items-center justify-center gap-4 border-t border-amber-500/20 pt-4 relative z-10">
            {/* Mic Toggle Button */}
            <Button
              variant={isMicMuted ? "destructive" : "secondary"}
              size="icon"
              className={`h-12 w-12 rounded-full shadow-md ${
                isMicMuted
                  ? "bg-red-950 text-red-400 border border-red-500/40"
                  : "bg-emerald-950 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-900"
              }`}
              onClick={() => {
                setIsMicMuted(!isMicMuted);
                if (!isMicMuted) {
                  if (recognitionRef.current) recognitionRef.current.abort();
                  toast.info("Microphone Muted");
                } else {
                  toast.success("Microphone Unmuted");
                  restartSpeechRecognition();
                }
              }}
              title={isMicMuted ? "Unmute Mic" : "Mute Mic"}
            >
              {isMicMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5 text-emerald-500" />}
            </Button>

            {/* Speaker Toggle Button */}
            <Button
              variant={isBotMuted ? "destructive" : "secondary"}
              size="icon"
              className="h-12 w-12 rounded-full shadow-md"
              onClick={() => {
                setIsBotMuted(!isBotMuted);
                if (!isBotMuted) {
                  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                  toast.info("Bot Audio Muted");
                } else {
                  toast.success("Bot Audio Enabled");
                }
              }}
              title={isBotMuted ? "Unmute Bot Audio" : "Mute Bot Audio"}
            >
              {isBotMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5 text-primary" />}
            </Button>

            {/* End Call Button */}
            <Button
              variant="destructive"
              className="h-12 px-6 rounded-full font-bold gap-2 shadow-lg bg-red-600 hover:bg-red-700 text-white"
              onClick={handleEndCall}
            >
              <PhoneOff className="h-5 w-5" /> End Call
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
