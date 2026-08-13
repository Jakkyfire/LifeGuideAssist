import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { User, Settings, LogOut, Image, ShieldAlert, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";

export function UserAvatarMenu({ userAvatar, userEmail, className = "h-7 w-7" }) {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [saveLoginDetails, setSaveLoginDetails] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState(userAvatar || "");

  useEffect(() => {
    const updateAvatar = () => {
      setAvatarUrl(localStorage.getItem("user_custom_avatar") || "");
    };
    updateAvatar();
    window.addEventListener("storage", updateAvatar);
    return () => window.removeEventListener("storage", updateAvatar);
  }, [userAvatar]);

  const handleConfirmLogout = async () => {
    try {
      if (!saveLoginDetails) {
        localStorage.removeItem("user_custom_avatar");
        localStorage.removeItem("hf_api_key");
        localStorage.removeItem("gemini_api_key");
        localStorage.removeItem("gemini_backup_key_1");
        localStorage.removeItem("gemini_backup_key_2");
      }
      await supabase.auth.signOut();
      toast.success("Logged out successfully");
      setShowLogoutModal(false);
      navigate({ to: "/auth" });
    } catch (err) {
      console.error("Logout error:", err);
      toast.error("An error occurred during log out.");
      navigate({ to: "/auth" });
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="User Profile & Account"
            className={`relative flex items-center justify-center rounded-full border border-amber-500/50 bg-amber-950/30 overflow-hidden transition-transform hover:scale-105 cursor-pointer hover:opacity-90 ${className}`}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="User Avatar" className="h-full w-full object-cover" />
            ) : (
              <User className="h-3.5 w-3.5 text-amber-400" />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-xl border-border/80 bg-card/95 backdrop-blur-md p-1.5 shadow-lg z-40">
          <DropdownMenuLabel className="px-2 py-1.5">
            <p className="text-xs font-semibold text-foreground truncate">
              {userEmail ? userEmail.split("@")[0] : "Account"}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">{userEmail || "Signed In User"}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="my-1 bg-border/60" />
          
          <DropdownMenuItem
            onClick={() => navigate({ to: "/settings" })}
            className="flex items-center gap-2 text-xs font-medium cursor-pointer rounded-lg px-2 py-1.5 hover:bg-accent"
          >
            <Image className="h-3.5 w-3.5 text-amber-500" />
            <span>Change Avatar</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => navigate({ to: "/settings" })}
            className="flex items-center gap-2 text-xs font-medium cursor-pointer rounded-lg px-2 py-1.5 hover:bg-accent"
          >
            <Settings className="h-3.5 w-3.5 text-primary" />
            <span>Settings</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="my-1 bg-border/60" />

          <DropdownMenuItem
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-2 text-xs font-semibold text-red-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer rounded-lg px-2 py-1.5 hover:bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5 text-red-500" />
            <span>Log Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Logout Confirmation Modal with full-screen blurred backdrop overlay */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md transition-all animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-card p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3 border-b border-border/60 pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-red-500">Log Out</h3>
                <p className="text-xs text-muted-foreground">Are you sure you want to end your current session?</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/60 bg-muted/40">
              <div className="space-y-0.5">
                <Label htmlFor="save-details-toggle" className="text-xs font-semibold text-foreground cursor-pointer">
                  Save log in details
                </Label>
                <p className="text-[11px] text-muted-foreground">Keep cached API keys & avatar preferences on this device</p>
              </div>
              <Switch
                id="save-details-toggle"
                checked={saveLoginDetails}
                onCheckedChange={setSaveLoginDetails}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowLogoutModal(false)}
                className="text-xs font-medium rounded-xl"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleConfirmLogout}
                className="text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white gap-1.5 px-4"
              >
                <LogOut className="h-3.5 w-3.5" /> Log Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
