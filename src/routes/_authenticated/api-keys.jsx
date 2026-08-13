import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Key,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  PanelLeftOpen,
  Eye,
  EyeOff,
  Cpu,
  RefreshCw,
  Sparkles,
  Crown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatarMenu } from "@/components/user-avatar-menu";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { useIsMobile } from "@/hooks/use-mobile";

export const POPULAR_MODELS = [
  {
    id: "Qwen/Qwen2.5-72B-Instruct",
    name: "Qwen 2.5 72B Instruct",
    desc: "Recommended flagship model with full tool calling & agent support.",
    badge: "PRO 70B",
    toolsSupported: true,
    isPremium: true,
  },
  {
    id: "meta-llama/Llama-3.3-70B-Instruct",
    name: "Llama 3.3 70B Instruct",
    desc: "Top-tier open weights model by Meta with tool support.",
    badge: "PRO 70B",
    toolsSupported: true,
    isPremium: true,
  },
  {
    id: "Qwen/Qwen2.5-Coder-32B-Instruct",
    name: "Qwen 2.5 Coder 32B",
    desc: "Fast programming model (text-only streaming).",
    badge: "Free Tier",
    toolsSupported: false,
    isPremium: false,
  },
  {
    id: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    name: "DeepSeek R1 Distill 32B",
    desc: "Reasoning and chain-of-thought model.",
    badge: "Free Tier",
    toolsSupported: false,
    isPremium: false,
  },
];

export const Route = createFileRoute("/_authenticated/api-keys")({
  head: () => ({
    meta: [
      { title: "API Keys & Models — Resource Bot" },
      { name: "description", content: "Configure your Hugging Face API key and AI model preferences." },
    ],
  }),
  component: ApiKeysPage,
});

function ApiKeysPage() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [hfApiKey, setHfApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [hfModel, setHfModel] = useState("Qwen/Qwen2.5-72B-Instruct");
  const [customModelInput, setCustomModelInput] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success: boolean, message: string } | null

  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

  useEffect(() => {
    const savedKey = localStorage.getItem("hf_api_key") || "";
    const savedModel = localStorage.getItem("hf_model") || "Qwen/Qwen2.5-Coder-32B-Instruct";
    const hasPremium = localStorage.getItem("is_premium") === "true";
    setIsPremium(hasPremium);

    setHfApiKey(savedKey);
    // Fallback to free tier model if saved model is premium and user is not PRO
    if (!hasPremium && (savedModel.includes("70B") || savedModel.includes("72B"))) {
      setHfModel("Qwen/Qwen2.5-Coder-32B-Instruct");
    } else {
      setHfModel(savedModel);
    }
  }, []);

  const testConnection = async () => {
    if (!hfApiKey.trim()) {
      toast.error("Please enter a Hugging Face API key first.");
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("https://router.huggingface.co/v1/models", {
        headers: {
          Authorization: `Bearer ${hfApiKey.trim()}`,
        },
      });
      if (res.ok) {
        setTestResult({ success: true, message: "Hugging Face API Key is valid and authorized!" });
        toast.success("API key verified successfully!");
      } else {
        const data = await res.json().catch(() => ({}));
        const errMsg = data.error || res.statusText || "Authorization failed";
        setTestResult({ success: false, message: `Error: ${errMsg}` });
        toast.error(`Verification failed: ${errMsg}`);
      }
    } catch (err) {
      setTestResult({ success: false, message: "Network error while verifying token." });
      toast.error("Network connection error.");
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const activeModel = customModelInput.trim() || hfModel;
    if (!isPremium && (activeModel.includes("70B") || activeModel.includes("72B") || customModelInput.trim())) {
      toast.error("70B+ Flagship Models and Custom Endpoints require Resource Bot PRO!", {
        action: {
          label: "Upgrade to PRO",
          onClick: () => navigate({ to: "/premium" }),
        },
      });
      return;
    }
    localStorage.setItem("hf_api_key", hfApiKey.trim());
    localStorage.setItem("hf_model", activeModel);
    toast.success("API Key and AI Model saved!");
    window.dispatchEvent(new Event("storage"));
  };

  return (
    <div className="app-backdrop flex h-screen w-full overflow-hidden">
      {sidebarOpen ? (
        isMobile ? (
          <>
            <div
              className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-50">
              <ChatSidebar onClose={() => setSidebarOpen(false)} />
            </div>
          </>
        ) : (
          <ChatSidebar onClose={() => setSidebarOpen(false)} />
        )
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="flex items-center justify-between border-b border-border/60 px-4 sm:px-6 py-3.5 bg-background/80 backdrop-blur-md sticky top-0 z-30 h-14 shrink-0">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Show sidebar"
                onClick={() => setSidebarOpen(true)}
                className="h-8 w-8 shrink-0"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate({ to: "/chat" })}
              className="gap-2 text-muted-foreground hover:text-foreground h-8"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Chat
            </Button>
            <div className="h-4 w-px bg-border/80" />
            <h1 className="font-display text-base sm:text-lg font-bold flex items-center gap-2 truncate">
              <Key className="h-5 w-5 text-primary shrink-0" /> API Keys & AI Models
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <UserAvatarMenu />
            <ThemeToggle />
          </div>
        </header>

        <div className="w-full max-w-full px-4 sm:px-8 py-8 space-y-6">
          {/* Section 1: Automated Backend Key Failover Status */}
          <Card className="rounded-md border-border bg-card/80 backdrop-blur-md p-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg font-bold">Automated Backend Key Failover</CardTitle>
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs">
                  Active & Managed
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Resource Bot automatically manages and rotates server-side Hugging Face & Gemini API keys (`HF_TOKEN_1`, `HF_TOKEN_2`, `HF_TOKEN_3`, `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`) with seamless rate-limit failover. Manual user key input is disabled for end-to-end security.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md p-3 text-xs flex items-center gap-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Backend quota resilience active. No manual key entry required.</span>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Model Selection */}
          <Card className="rounded-md border-border bg-card/80 backdrop-blur-md p-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">AI Model Selection</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Choose the primary intelligence model for Resource Bot agent reasoning, map generation, and web previews.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-2">
                {POPULAR_MODELS.map((model) => {
                  const selected = hfModel === model.id && !customModelInput.trim();
                  const locked = model.isPremium && !isPremium;
                  return (
                    <div
                      key={model.id}
                      onClick={() => {
                        if (locked) {
                          toast.error("🔒 Qwen 72B & Llama 70B models require Resource Bot PRO!", {
                            action: {
                              label: "Upgrade to PRO",
                              onClick: () => navigate({ to: "/premium" }),
                            },
                          });
                          return;
                        }
                        setHfModel(model.id);
                        setCustomModelInput("");
                      }}
                      className={`cursor-pointer rounded-xl border p-4 transition-all space-y-2 relative ${
                        locked
                          ? "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50"
                          : selected
                            ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary"
                            : "border-border hover:border-border/80 bg-background/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                          {model.name}
                          {locked && <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                        </span>
                        <Badge
                          variant={locked ? "outline" : selected ? "default" : "secondary"}
                          className={`text-[10px] px-1.5 py-0 ${locked ? "border-amber-500/50 text-amber-500" : ""}`}
                        >
                          {locked ? "PRO Only" : model.badge}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug">{model.desc}</p>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                        {model.toolsSupported ? (
                          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                            <Sparkles className="h-3 w-3" /> Tools Enabled
                          </span>
                        ) : (
                          <span>Text Streaming</span>
                        )}
                        {locked && (
                          <span className="text-amber-500 font-medium hover:underline">
                            Upgrade to unlock
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Custom Model Path */}
              <div className="space-y-2 pt-2">
                <Label htmlFor="custom-model" className="text-xs font-semibold">
                  Or Specify Custom Hugging Face Model Endpoint
                </Label>
                <Input
                  id="custom-model"
                  type="text"
                  placeholder="e.g. meta-llama/Llama-3.1-8B-Instruct"
                  value={customModelInput}
                  onChange={(e) => setCustomModelInput(e.target.value)}
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Active model path:{" "}
                  <code className="font-mono text-primary font-bold">
                    {customModelInput.trim() || hfModel}
                  </code>
                </p>
              </div>
            </CardContent>
            <CardFooter className="pt-2">
              <Button onClick={handleSave} className="w-full font-semibold">
                Save API & Model Settings
              </Button>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}
