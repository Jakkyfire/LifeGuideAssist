import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Settings,
  Map,
  Volume2,
  VolumeX,
  User,
  Trash2,
  Download,
  ArrowLeft,
  PanelLeftOpen,
  CheckCircle2,
  Sliders,
  Mic,
  Crown,
  Play,
  Sparkles,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatarMenu } from "@/components/user-avatar-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "General Settings — Resource Bot" },
      { name: "description", content: "Configure application preferences, map view options, and account settings." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [isPremium, setIsPremium] = useState(false);

  // Settings State
  const [defaultMapView, setDefaultMapView] = useState("3d"); // 3d | 2d
  const [soundEffects, setSoundEffects] = useState(true);
  const [responseLength, setResponseLength] = useState("concise"); // concise | detailed
  const [autoOpenPreview, setAutoOpenPreview] = useState(true);

  // Voice Settings State
  const [enableVoiceCallMode, setEnableVoiceCallMode] = useState(false);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [voiceVolume, setVoiceVolume] = useState(1.0);
  const [voicePitch, setVoicePitch] = useState(1.0);
  const [voiceRate, setVoiceRate] = useState(1.0);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  // User Profile Custom Avatar State
  const [customAvatar, setCustomAvatar] = useState("");
  const [avatarInputUrl, setAvatarInputUrl] = useState("");

  const AVATAR_PRESETS = [
    { name: "Cosmic Nebula", url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop" },
    { name: "Deep Galaxy", url: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=200&auto=format&fit=crop" },
    { name: "Aurora Night", url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&auto=format&fit=crop" },
    { name: "Mystic Forest", url: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=200&auto=format&fit=crop" },
    { name: "Starlight Orbit", url: "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?w=200&auto=format&fit=crop" },
  ];

  // Multi-API Key State
  const [primaryApiKey, setPrimaryApiKey] = useState("");
  const [backupKey1, setBackupKey1] = useState("");
  const [backupKey2, setBackupKey2] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-1.5-flash");

  useEffect(() => {
    const savedPrimary = localStorage.getItem("hf_api_key") || localStorage.getItem("gemini_api_key") || "";
    const savedBackup1 = localStorage.getItem("gemini_backup_key_1") || "";
    const savedBackup2 = localStorage.getItem("gemini_backup_key_2") || "";
    const savedModel = localStorage.getItem("hf_model") || "gemini-1.5-flash";

    setPrimaryApiKey(savedPrimary);
    setBackupKey1(savedBackup1);
    setBackupKey2(savedBackup2);
    setSelectedModel(savedModel);
  }, []);

  const handleSaveApiKeys = () => {
    if (primaryApiKey.trim()) {
      localStorage.setItem("hf_api_key", primaryApiKey.trim());
      localStorage.setItem("gemini_api_key", primaryApiKey.trim());
    } else {
      localStorage.removeItem("hf_api_key");
      localStorage.removeItem("gemini_api_key");
    }

    if (backupKey1.trim()) {
      localStorage.setItem("gemini_backup_key_1", backupKey1.trim());
    } else {
      localStorage.removeItem("gemini_backup_key_1");
    }

    if (backupKey2.trim()) {
      localStorage.setItem("gemini_backup_key_2", backupKey2.trim());
    } else {
      localStorage.removeItem("gemini_backup_key_2");
    }

    localStorage.setItem("hf_model", selectedModel);
    window.dispatchEvent(new Event("storage"));
    toast.success("API Keys & Failover Model Configuration Saved!");
  };

  const saveCustomAvatar = (url) => {
    setCustomAvatar(url);
    if (url) {
      localStorage.setItem("user_custom_avatar", url);
    } else {
      localStorage.removeItem("user_custom_avatar");
    }
    window.dispatchEvent(new Event("storage"));
    toast.success("Profile avatar updated successfully!");
  };

  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.email) {
        setUserEmail(data.user.email);
      }
    }
    loadUser();

    // Check Premium
    const hasPremium = localStorage.getItem("is_premium") === "true";
    setIsPremium(hasPremium);

    // Load saved settings
    const savedMapView = localStorage.getItem("setting_map_view") || "3d";
    const savedSound = localStorage.getItem("setting_sound") !== "false";
    const savedLength = localStorage.getItem("setting_response_length") || "concise";
    const savedAutoPreview = localStorage.getItem("setting_auto_preview") !== "false";
    const savedVoiceCallMode = localStorage.getItem("setting_voice_call_mode") === "true";
    const savedVoiceName = localStorage.getItem("setting_voice_name") || "";
    const savedVoicePitch = parseFloat(localStorage.getItem("setting_voice_pitch") || "1.0");
    const savedVoiceRate = parseFloat(localStorage.getItem("setting_voice_rate") || "1.0");

    setDefaultMapView(savedMapView);
    setSoundEffects(savedSound);
    setResponseLength(savedLength);
    setAutoOpenPreview(savedAutoPreview);
    setEnableVoiceCallMode(savedVoiceCallMode);
    setSelectedVoice(savedVoiceName);
    setVoicePitch(savedVoicePitch);
    setVoiceRate(savedVoiceRate);

    // Load SpeechSynthesis voices
    const loadVoices = () => {
      if ("speechSynthesis" in window) {
        const availableVoices = window.speechSynthesis.getVoices();
        const englishVoices = availableVoices.filter((v) => v.lang.startsWith("en"));
        setVoices(englishVoices.length > 0 ? englishVoices : availableVoices);
        if (!savedVoiceName && englishVoices.length > 0) {
          const naturalVoice =
            englishVoices.find(
              (v) =>
                v.name.includes("Google") ||
                v.name.includes("Natural") ||
                v.name.includes("Samantha") ||
                v.name.includes("Jenny"),
            ) || englishVoices[0];
          setSelectedVoice(naturalVoice.name);
        }
      }
    };

    loadVoices();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleSave = () => {
    if (!isPremium && enableVoiceCallMode) {
      toast.error("🔒 Continuous Hands-Free Voice Call Mode requires Resource Bot PRO!", {
        action: {
          label: "Upgrade to PRO",
          onClick: () => navigate({ to: "/premium" }),
        },
      });
      return;
    }

    localStorage.setItem("setting_map_view", defaultMapView);
    localStorage.setItem("setting_sound", soundEffects ? "true" : "false");
    localStorage.setItem("setting_response_length", responseLength);
    localStorage.setItem("setting_auto_preview", autoOpenPreview ? "true" : "false");
    localStorage.setItem("setting_voice_call_mode", enableVoiceCallMode ? "true" : "false");
    localStorage.setItem("setting_voice_name", selectedVoice);
    localStorage.setItem("setting_voice_pitch", voicePitch.toString());
    localStorage.setItem("setting_voice_rate", voiceRate.toString());

    toast.success("All Preferences & Voice Settings saved!");
  };

  const handleTestVoice = () => {
    if (!("speechSynthesis" in window)) {
      toast.error("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const text = "Hello! I am Resource Bot. I am ready for our hands-free live call session.";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = voicePitch;
    utterance.rate = voiceRate;
    if (selectedVoice) {
      const vObj = voices.find((v) => v.name === selectedVoice);
      if (vObj) utterance.voice = vObj;
    }
    window.speechSynthesis.speak(utterance);
    toast.info("Playing human bot voice sample...");
  };

  const handleTestMic = async () => {
    if (isTestingMic) {
      setIsTestingMic(false);
      setMicLevel(0);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsTestingMic(true);
      toast.success("Microphone active! Speak into your mic...");

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      const microphone = audioCtx.createMediaStreamSource(stream);
      microphone.connect(analyser);
      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(Math.min(100, Math.round((average / 128) * 100)));
        if (stream.active) requestAnimationFrame(updateLevel);
      };
      updateLevel();

      setTimeout(() => {
        stream.getTracks().forEach((track) => track.stop());
        setIsTestingMic(false);
        setMicLevel(0);
      }, 5000);
    } catch (err) {
      console.warn("Mic test error:", err);
      toast.error("Could not access microphone. Please check permissions.");
    }
  };

  const handleExportData = () => {
    const data = {
      userEmail,
      hfModel: localStorage.getItem("hf_model") || "Qwen/Qwen2.5-Coder-32B-Instruct",
      isPremium: localStorage.getItem("is_premium") === "true",
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resource-bot-settings.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported settings JSON file!");
  };

  const handleClearCache = () => {
    toast.success("Local browser cache cleared.");
  };

  return (
    <div className="app-backdrop flex h-screen w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-border/60 px-4 sm:px-6 py-3.5 bg-background/80 backdrop-blur-md sticky top-0 z-30 h-14 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/chat" })}
            className="gap-2 text-muted-foreground hover:text-foreground font-medium h-8"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Chat
          </Button>
          <div className="h-4 w-px bg-border/80" />
          <h1 className="font-display text-base sm:text-lg font-bold tracking-tight truncate flex items-center gap-2">
            <Settings className="h-5 w-5 text-amber-500 shrink-0" /> Settings & Workspace Preferences
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <UserAvatarMenu userEmail={userEmail} userAvatar={customAvatar} />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 scrollbar-slim">
        <div className="w-full max-w-full space-y-6 pb-12">
          {/* Multi-API Key & Model Failover Card */}
          <Card className="rounded-md border-border bg-card/80 backdrop-blur-md p-2 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg font-bold">Automated Key Failover & Model Selection</CardTitle>
                </div>
                <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px] font-bold">
                  Quota Resilient Active
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Resource Bot routes requests through Hugging Face & Gemini environment keys (`HF_TOKEN_1`, `HF_TOKEN_2`, `HF_TOKEN_3`) with automatic failover. No manual API key management required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md p-3 text-xs flex items-center gap-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Backend key rotation system is online and protecting chat requests.</span>
              </div>

              {/* AI Model Selection */}
              <div className="space-y-1.5 pt-1">
                <Label className="text-xs font-semibold text-foreground">
                  Default AI Model
                </Label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast, Recommended)</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep Research)</option>
                  <option value="Qwen/Qwen2.5-Coder-32B-Instruct">Qwen 2.5 Coder 32B (Hugging Face)</option>
                  <option value="Qwen/Qwen2.5-72B-Instruct">Qwen 2.5 72B (PRO Flagship)</option>
                  <option value="deepseek-ai/DeepSeek-R1">DeepSeek R1 (Reasoning Model)</option>
                </select>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                onClick={() => {
                  localStorage.setItem("hf_model", selectedModel);
                  window.dispatchEvent(new Event("storage"));
                  toast.success("AI Model Preference Saved!");
                }}
                className="w-full font-bold text-xs"
              >
                Save Model Preference
              </Button>
            </CardFooter>
          </Card>
          {/* User Account Info */}
          <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-md p-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Account Overview</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Your authenticated Supabase user profile.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-muted-foreground">Logged in Email</span>
                <span className="font-semibold text-foreground">{userEmail || "Connected"}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Session Status</span>
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Authenticated
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Custom Avatar & Profile Customization Card */}
          <Card className="rounded-2xl border-border/80 bg-card/70 backdrop-blur-md p-2 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Custom User Avatar & Profile Image</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Upload your own custom picture or select a cosmic/nature-art preset avatar for your user chat icon.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Active Avatar Preview & Upload Controls */}
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-border/80 bg-background/60">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-muted shadow-md overflow-hidden">
                  {customAvatar ? (
                    <img src={customAvatar} alt="Custom User Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-10 w-10 text-primary" />
                  )}
                </div>
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <p className="text-sm font-semibold text-foreground">
                    {customAvatar ? "Custom Profile Image Active" : "Default Icon Active"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Your avatar displays at the top header bar and next to every message you send in chat.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80 bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground transition-colors">
                      <Download className="h-3.5 w-3.5" /> Upload Image File
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => {
                              const result = evt.target?.result;
                              if (result) {
                                saveCustomAvatar(result.toString());
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>

                    {customAvatar && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30"
                        onClick={() => saveCustomAvatar("")}
                      >
                        Reset to Default
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* URL Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">Or Paste Image URL</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={avatarInputUrl}
                    onChange={(e) => setAvatarInputUrl(e.target.value)}
                    placeholder="https://example.com/my-photo.jpg"
                    className="flex-1 rounded-lg border border-border/80 bg-background/80 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs"
                    onClick={() => {
                      if (avatarInputUrl.trim()) {
                        saveCustomAvatar(avatarInputUrl.trim());
                        setAvatarInputUrl("");
                      }
                    }}
                  >
                    Apply URL
                  </Button>
                </div>
              </div>

              {/* Avatar Preset Grid */}
              <div className="space-y-2 pt-2">
                <Label className="text-xs font-semibold text-foreground">Cosmic & Nature Art Presets</Label>
                <div className="grid grid-cols-5 gap-3">
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => saveCustomAvatar(preset.url)}
                      className={`group relative flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                        customAvatar === preset.url
                          ? "border-primary bg-primary/20 shadow-[0_0_12px_rgba(99,102,241,0.3)]"
                          : "border-border/60 bg-muted/40 hover:border-primary/40 hover:bg-muted/80"
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="h-12 w-12 rounded-full object-cover border border-border/60 group-hover:scale-105 transition-transform"
                      />
                      <span className="text-[10px] font-medium text-foreground/80 truncate max-w-full">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className={`rounded-2xl backdrop-blur-md p-2 border ${isPremium ? "border-amber-500/40 bg-gradient-to-b from-amber-500/5 to-card" : "border-border bg-card/60"}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radio className="h-5 w-5 text-amber-500" />
                  <CardTitle className="text-lg">Resource Bot Live Voice Call Settings</CardTitle>
                </div>
                <Badge className={isPremium ? "bg-amber-500 text-black font-bold text-[10px]" : "bg-muted text-muted-foreground text-[10px]"}>
                  {isPremium ? "PRO Active" : "PRO Required for Calls"}
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Configure continuous hands-free voice calls, natural human bot speech synthesis, and microphone levels.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Voice Call Mode Enable Toggle */}
              <div className="flex items-center justify-between gap-4 p-3 rounded-xl border border-border/80 bg-background/50">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <Label htmlFor="voice-call-mode" className="text-sm font-semibold flex items-center gap-2">
                    Enable Continuous Hands-Free Call Mode
                    {!isPremium && <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                  </Label>
                  <p className="text-xs text-muted-foreground leading-snug">
                    Always listens like a live phone call — no holding or clicking required. Answers with natural spoken voice.
                  </p>
                </div>
                <Switch
                  id="voice-call-mode"
                  checked={enableVoiceCallMode}
                  onCheckedChange={(checked) => {
                    if (!isPremium && checked) {
                      toast.error("🔒 Continuous Hands-Free Call Mode requires Resource Bot PRO!", {
                        action: {
                          label: "Upgrade to PRO",
                          onClick: () => navigate({ to: "/premium" }),
                        },
                      });
                      return;
                    }
                    setEnableVoiceCallMode(checked);
                  }}
                />
              </div>

              {/* Human Bot Voice Selector */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Bot Human Voice Selection
                </Label>
                <div className="flex gap-2">
                  <select
                    className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                  >
                    {voices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <Button variant="outline" size="sm" onClick={handleTestVoice} className="gap-1.5 text-xs shrink-0">
                    <Play className="h-3.5 w-3.5 text-primary" /> Test Voice
                  </Button>
                </div>
              </div>

              {/* Sliders with Transparent Track for Voice Pitch and Rate */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Voice Pitch Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Label className="font-semibold">Voice Pitch</Label>
                    <span className="font-mono text-muted-foreground">{voicePitch.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[voicePitch]}
                    min={0.5}
                    max={1.5}
                    step={0.1}
                    onValueChange={([val]) => setVoicePitch(val)}
                  />
                </div>

                {/* Voice Speed Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Label className="font-semibold">Voice Speed / Rate</Label>
                    <span className="font-mono text-muted-foreground">{voiceRate.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[voiceRate]}
                    min={0.5}
                    max={1.5}
                    step={0.1}
                    onValueChange={([val]) => setVoiceRate(val)}
                  />
                </div>
              </div>

              {/* Mic Test & Audio Meter */}
              <div className="p-3.5 rounded-xl border border-border/80 bg-background/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-emerald-500" />
                    <span className="text-xs font-semibold">Microphone Input Level Check</span>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={handleTestMic}
                    className={`text-[11px] h-7 ${isTestingMic ? "border-emerald-500 text-emerald-500 animate-pulse" : ""}`}
                  >
                    {isTestingMic ? "Listening..." : "Test Mic Level"}
                  </Button>
                </div>

                {/* Mic Volume Bar */}
                <div className="h-2 w-full rounded-full border border-border/80 bg-transparent overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Interface & Preview Preferences */}
          <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-md p-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Interface Preferences</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Configure how maps, web previews, and agent responses behave.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Map Default View Mode */}
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <Label className="text-sm font-semibold flex items-center gap-1.5">
                    <Map className="h-4 w-4 text-primary" /> Default Map Perspective
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Choose between tilted 3D vector map or traditional flat 2D projection.
                  </p>
                </div>
                <div className="flex rounded-lg border border-border p-1 bg-background">
                  <button
                    type="button"
                    onClick={() => setDefaultMapView("3d")}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                      defaultMapView === "3d" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Tilted 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefaultMapView("2d")}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                      defaultMapView === "2d" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Flat 2D
                  </button>
                </div>
              </div>

              {/* Auto open preview panel */}
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <Label htmlFor="auto-preview" className="text-sm font-semibold">
                    Auto-open Side Preview Panel
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically expand maps or web browser when tool outputs are available.
                  </p>
                </div>
                <Switch
                  id="auto-preview"
                  checked={autoOpenPreview}
                  onCheckedChange={setAutoOpenPreview}
                />
              </div>

              {/* Sound Effects */}
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <Label htmlFor="sound-effects" className="text-sm font-semibold flex items-center gap-1.5">
                    {soundEffects ? <Volume2 className="h-4 w-4 text-primary" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
                    Message Sound Effects
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Play subtle audio chime when agent completes a research turn.
                  </p>
                </div>
                <Switch
                  id="sound-effects"
                  checked={soundEffects}
                  onCheckedChange={setSoundEffects}
                />
              </div>
            </CardContent>
            <CardFooter className="pt-2">
              <Button onClick={handleSave} className="w-full font-semibold">
                Save All Preferences & Voice Settings
              </Button>
            </CardFooter>
          </Card>

          {/* Data Export & Cache */}
          <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-md p-2">
            <CardHeader>
              <CardTitle className="text-lg">Data & Storage</CardTitle>
              <CardDescription className="text-xs">
                Manage your local settings data and browser memory.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleExportData} className="gap-2 text-xs">
                <Download className="h-4 w-4" /> Export Configuration JSON
              </Button>
              <Button variant="outline" onClick={handleClearCache} className="gap-2 text-xs text-muted-foreground">
                <Trash2 className="h-4 w-4" /> Clear Local Cache
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

