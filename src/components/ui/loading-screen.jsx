import { motion } from "motion/react";
import logo from "@/assets/resource-bot-logo.png";
import { Sparkles } from "lucide-react";

export function LoadingScreen({ message = "Loading Resource Bot workspace..." }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-background text-foreground app-backdrop transition-colors duration-300">
      {/* Background soft theme glow */}
      <div className="absolute h-72 w-72 rounded-full bg-primary/10 blur-3xl pointer-events-none animate-pulse" />

      <div className="relative flex flex-col items-center max-w-sm text-center space-y-6">
        {/* Animated Logo Container */}
        <div className="relative flex items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.5, 0.2] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="absolute -inset-4 rounded-full bg-primary/20 blur-md"
          />
          <motion.img
            src={logo}
            alt="Resource Bot"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="relative h-20 w-20 object-contain drop-shadow-xl"
          />
        </div>

        {/* Title & Status */}
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold tracking-tight flex items-center justify-center gap-2 text-foreground">
            Resource Bot <Sparkles className="h-5 w-5 text-amber-500 animate-spin" />
          </h2>
          <p className="text-xs text-muted-foreground font-medium animate-pulse">{message}</p>
        </div>

        {/* Animated Progress Bar */}
        <div className="h-1.5 w-48 overflow-hidden rounded bg-muted">
          <motion.div
            className="h-full bg-[#8C6D31] dark:bg-[#CD7F32] shadow-sm"
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
          />
        </div>
      </div>
    </div>
  );
}
