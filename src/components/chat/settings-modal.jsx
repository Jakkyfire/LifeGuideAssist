import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Key,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Crown,
} from "lucide-react";
import { toast } from "sonner";

const POPULAR_MODELS = [
  { id: "Qwen/Qwen2.5-Coder-32B-Instruct", name: "Qwen 2.5 Coder 32B (Recommended)" },
  { id: "meta-llama/Llama-3.3-70B-Instruct", name: "Llama 3.3 70B Instruct" },
  { id: "mistralai/Mistral-7B-Instruct-v0.3", name: "Mistral 7B Instruct v0.3" },
  { id: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B", name: "DeepSeek R1 Distill Qwen 32B" },
];

export function SettingsModal({ open, onOpenChange }) {
  const [hfApiKey, setHfApiKey] = useState("");
  const [hfModel, setHfModel] = useState("Qwen/Qwen2.5-Coder-32B-Instruct");
  const [isTesting, setIsTesting] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    if (open) {
      const savedKey = localStorage.getItem("hf_api_key") || "";
      const savedModel = localStorage.getItem("hf_model") || "Qwen/Qwen2.5-Coder-32B-Instruct";
      const premiumState = localStorage.getItem("is_premium") === "true";
      setHfApiKey(savedKey);
      setHfModel(savedModel);
      setIsPremium(premiumState);
    }
  }, [open]);

  const handleSave = () => {
    localStorage.setItem("hf_api_key", hfApiKey.trim());
    localStorage.setItem("hf_model", hfModel.trim());
    localStorage.setItem("is_premium", isPremium ? "true" : "false");
    toast.success("Settings saved successfully!");
    onOpenChange(false);
  };

  const testConnection = async () => {
    if (!hfApiKey.trim()) {
      toast.error("Please enter a Hugging Face API key first.");
      return;
    }
    setIsTesting(true);
    try {
      const res = await fetch("https://router.huggingface.co/v1/models", {
        headers: {
          Authorization: `Bearer ${hfApiKey.trim()}`,
        },
      });
      if (res.ok) {
        toast.success("Hugging Face API key is valid and connected!");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(`Connection failed: ${data.error || res.statusText}`);
      }
    } catch (err) {
      toast.error("Network error while testing connection.");
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl bg-card p-6 shadow-2xl border border-border">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Key className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-xl font-semibold">
                API & Model Settings
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Configure your Hugging Face API key and model preferences for Resource Bot.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Hugging Face API Key */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="hf-key" className="text-sm font-medium">
                Hugging Face API Key
              </Label>
              <a
                href="https://huggingface.co/settings/tokens"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                Get Token <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex gap-2">
              <Input
                id="hf-key"
                type="password"
                placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxx"
                value={hfApiKey}
                onChange={(e) => setHfApiKey(e.target.value)}
                className="font-mono text-sm"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={testConnection}
                disabled={isTesting}
              >
                {isTesting ? "Testing..." : "Test"}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Your API key is stored locally in your browser and sent directly to Hugging Face
              Inference API.
            </p>
          </div>

          {/* Model Selection */}
          <div className="space-y-2">
            <Label htmlFor="hf-model" className="text-sm font-medium">
              Model ID
            </Label>
            <select
              id="hf-model"
              value={hfModel}
              onChange={(e) => setHfModel(e.target.value)}
              className="w-full rounded-xl border border-input bg-background p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {POPULAR_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id})
                </option>
              ))}
            </select>
            <Input
              type="text"
              placeholder="Or enter custom Hugging Face model path..."
              value={hfModel}
              onChange={(e) => setHfModel(e.target.value)}
              className="mt-1 font-mono text-xs"
            />
          </div>

          {/* Premium Tier Section */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-500" />
                <span className="font-display text-sm font-semibold text-foreground">
                  Resource Bot Premium
                </span>
              </div>
              <Badge
                variant={isPremium ? "default" : "secondary"}
                className={isPremium ? "bg-amber-500 text-black font-semibold" : ""}
              >
                {isPremium ? "ACTIVE" : "FREE TIER"}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Premium unlocks file attachment analysis, higher context limits, priority bin
              scheduling lookups, and custom Hugging Face model endpoints.
            </p>

            <Button
              type="button"
              variant={isPremium ? "outline" : "default"}
              size="sm"
              className={
                !isPremium
                  ? "w-full bg-gradient-to-r from-amber-500 to-amber-600 text-black font-semibold hover:from-amber-600 hover:to-amber-700"
                  : "w-full"
              }
              onClick={() => {
                const next = !isPremium;
                setIsPremium(next);
                if (next) {
                  toast.success("🎉 Welcome to Resource Bot Premium!");
                } else {
                  toast.info("Switched to Free Tier.");
                }
              }}
            >
              {isPremium ? "Manage Subscription (Active)" : "Upgrade to Premium (Instant Access)"}
            </Button>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave}>
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
