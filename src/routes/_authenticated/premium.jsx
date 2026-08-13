import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Crown,
  CheckCircle2,
  Sparkles,
  Zap,
  ArrowLeft,
  ShieldCheck,
  Calendar,
  CalendarDays,
  Check,
  CreditCard,
  PauseCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
  User,
  Mail,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatarMenu } from "@/components/user-avatar-menu";

export const Route = createFileRoute("/_authenticated/premium")({
  head: () => ({
    meta: [
      { title: "Premium Subscription — Resource Bot" },
      { name: "description", content: "Upgrade or manage your Resource Bot Premium PRO subscription." },
    ],
  }),
  component: PremiumPage,
});

function PremiumPage() {
  const navigate = useNavigate();
  const [isPremium, setIsPremium] = useState(false);
  const [billingCycle, setBillingCycle] = useState("yearly"); // 'monthly' | 'yearly'
  const [isPaused, setIsPaused] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Checkout form state
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [billingEmail, setBillingEmail] = useState("");

  useEffect(() => {
    setIsPremium(localStorage.getItem("is_premium") === "true");
    setIsPaused(localStorage.getItem("is_premium_paused") === "true");
  }, []);

  const togglePremium = (targetState) => {
    localStorage.setItem("is_premium", targetState ? "true" : "false");
    if (!targetState) {
      localStorage.removeItem("is_premium_paused");
      setIsPaused(false);
    }
    setIsPremium(targetState);
    window.dispatchEvent(new Event("storage"));
    if (targetState) {
      toast.success("🎉 Welcome to Resource Bot Premium PRO!");
      setShowCheckout(false);
    } else {
      toast.info("Subscription downgraded to Free Tier.");
    }
  };

  const handlePauseToggle = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    localStorage.setItem("is_premium_paused", nextPaused ? "true" : "false");
    if (nextPaused) {
      toast.info("Subscription paused for 30 days. You won't be billed during this period.");
    } else {
      toast.success("Subscription resumed successfully!");
    }
  };

  const handleCancelSubscription = () => {
    togglePremium(false);
    setShowCancelConfirm(false);
    toast.error("Subscription canceled. You have reverted to the Free Tier.");
  };

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    if (!cardNumber || !cardExp || !cardCvc) {
      toast.error("Please complete all payment fields.");
      return;
    }
    togglePremium(true);
  };

  return (
    <div className="min-h-screen w-full bg-background flex flex-col overflow-y-auto">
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
          <h1 className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" /> Resource Bot Premium
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <UserAvatarMenu />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 w-full">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mx-auto w-full max-w-5xl px-6 py-10 space-y-10"
        >
          {isPremium ? (
            /* =================================================================== */
            /* PREMIUM ACTIVE STATE: SUBSCRIPTION MANAGEMENT PORTAL                 */
            /* =================================================================== */
            <div className="space-y-8 max-w-4xl mx-auto">
              {/* Active Plan Header Banner */}
              <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-card to-amber-500/10 p-6 sm:p-8 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-amber-500 text-black font-extrabold text-xs px-2.5 py-0.5">
                        <Crown className="h-3.5 w-3.5 mr-1 inline fill-black" /> PRO MEMBER ACTIVE
                      </Badge>
                      {isPaused ? (
                        <Badge variant="outline" className="border-amber-500/60 bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-xs">
                          <PauseCircle className="h-3.5 w-3.5 mr-1 inline" /> PAUSED
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-600 text-white font-bold text-xs">
                          <ShieldCheck className="h-3.5 w-3.5 mr-1 inline" /> ACTIVE
                        </Badge>
                      )}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold">
                      Manage Subscription Portal
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {isPaused
                        ? "Your subscription is currently paused. Resume anytime to reactivate billing."
                        : `Your PRO plan is active (${billingCycle === "yearly" ? "$9.60/mo, billed annually" : "$12.00/mo"}). Next billing date: Sept 12, 2026.`}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      onClick={handlePauseToggle}
                      className="gap-2 border-amber-500/40 hover:bg-amber-500/10 text-xs font-semibold"
                    >
                      {isPaused ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 text-emerald-500" /> Resume Subscription
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3.5 w-3.5 text-amber-500" /> Pause Subscription
                        </>
                      )}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => setShowCancelConfirm(true)}
                      className="gap-2 text-xs font-semibold"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel / Shut Down
                    </Button>
                  </div>
                </div>
              </div>

              {/* Cancel Confirmation Modal */}
              <AnimatePresence>
                {showCancelConfirm && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="rounded-2xl border border-destructive/50 bg-destructive/10 p-6 space-y-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h3 className="font-display text-sm font-bold text-foreground">
                          Are you sure you want to cancel your PRO subscription?
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          You will lose access to 70B+ Hugging Face models, continuous hands-free voice calls, unlimited file uploads, and 3D maps.
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowCancelConfirm(false)}
                        className="text-xs"
                      >
                        Keep Subscription
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleCancelSubscription}
                        className="text-xs font-bold"
                      >
                        Confirm Cancellation
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Subscription Management Details */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="rounded-2xl border-border bg-card/60 p-2">
                  <CardHeader>
                    <CardTitle className="font-display text-base font-bold flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-amber-500" /> Payment Method & Billing
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Card on file and current billing preferences.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-background/50">
                      <div className="flex items-center gap-2.5">
                        <CreditCard className="h-4 w-4 text-primary" />
                        <div>
                          <p className="font-semibold text-foreground">•••• •••• •••• 4242</p>
                          <p className="text-[10px] text-muted-foreground">Expires 12/28</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">Primary</Badge>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground pt-1">
                      <span>Billing Term:</span>
                      <span className="font-medium text-foreground">
                        {billingCycle === "yearly" ? "Annual ($115.20/yr)" : "Monthly ($12.00/mo)"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl border-border bg-card/60 p-2">
                  <CardHeader>
                    <CardTitle className="font-display text-base font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-500" /> Subscription Actions
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Adjust your plan options or switch billing terms.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2 text-xs h-9"
                      onClick={() => setBillingCycle(billingCycle === "yearly" ? "monthly" : "yearly")}
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-primary" />
                      Switch to {billingCycle === "yearly" ? "Monthly Billing ($12/mo)" : "Annual Billing (Save 20%)"}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2 text-xs h-9 text-muted-foreground hover:text-foreground"
                      onClick={() => togglePremium(false)}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Downgrade to Free Tier
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            /* =================================================================== */
            /* NON-PREMIUM STATE: PLAN OPTIONS PAGE & CHECKOUT                     */
            /* =================================================================== */
            <div className="space-y-10">
              {/* Header Banner */}
              <div className="text-center space-y-3 max-w-2xl mx-auto">
                <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-3 py-1 text-xs font-semibold rounded-full">
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-500 inline" /> Agentic Power Tier
                </Badge>
                <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  Supercharge your research desk
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  Unlock priority 70B+ Hugging Face models, continuous hands-free voice call mode, document uploads, and 3D maps.
                </p>

                {/* Distinct Billing Selectors (Monthly vs Yearly) */}
                <div className="pt-6">
                  <p className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-3">
                    Select Your Preferred Billing Term
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                    {/* Monthly Selector */}
                    <button
                      type="button"
                      onClick={() => setBillingCycle("monthly")}
                      className={`relative flex items-center justify-between p-3.5 rounded-xl border transition-all text-left ${
                        billingCycle === "monthly"
                          ? "border-amber-500 bg-amber-500/10 shadow-md ring-1 ring-amber-500"
                          : "border-border bg-card/60 hover:border-border/80 hover:bg-card"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            billingCycle === "monthly" ? "bg-amber-500 text-black" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <Calendar className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Monthly Billing</p>
                          <p className="text-[11px] text-muted-foreground">$12.00 / month</p>
                        </div>
                      </div>
                      {billingCycle === "monthly" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-black">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>

                    {/* Yearly Selector */}
                    <button
                      type="button"
                      onClick={() => setBillingCycle("yearly")}
                      className={`relative flex items-center justify-between p-3.5 rounded-xl border transition-all text-left ${
                        billingCycle === "yearly"
                          ? "border-amber-500 bg-amber-500/10 shadow-md ring-1 ring-amber-500"
                          : "border-border bg-card/60 hover:border-border/80 hover:bg-card"
                      }`}
                    >
                      <div className="absolute -top-2.5 right-3">
                        <Badge className="bg-emerald-600 text-white text-[9px] font-extrabold px-1.5 py-0">
                          SAVE 20%
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            billingCycle === "yearly" ? "bg-amber-500 text-black" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <CalendarDays className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Annual Billing</p>
                          <p className="text-[11px] text-muted-foreground">$9.60 / mo ($115.20/yr)</p>
                        </div>
                      </div>
                      {billingCycle === "yearly" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-black">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Pricing Grid */}
              <div className="grid gap-8 md:grid-cols-2 max-w-4xl mx-auto">
                {/* Free Plan */}
                <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                  <Card className="relative rounded-2xl border-border bg-card/60 backdrop-blur-md p-2 flex flex-col justify-between h-full">
                    <CardHeader className="space-y-2">
                      <Badge variant="outline" className="w-fit text-xs">Standard Free</Badge>
                      <CardTitle className="font-display text-2xl font-bold">Free Tier</CardTitle>
                      <CardDescription className="text-xs">Essential research agent with basic Hugging Face integration.</CardDescription>
                      <div className="pt-4">
                        <span className="font-display text-4xl font-extrabold">$0</span>
                        <span className="text-xs text-muted-foreground"> / forever</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4 text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span>Standard 32B Coding Model access</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span>Interactive 2D & 3D place map tools</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span>UK household bin collection lookups</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground/60 line-through">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Priority 70B+ Flagship Hugging Face models</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground/60 line-through">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Continuous Hands-Free Discord Voice Calls</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground/60 line-through">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Document & image file attachment analysis</span>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-6">
                      <Button variant="outline" className="w-full" disabled>
                        Current Free Plan
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>

                {/* Pro Plan */}
                <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                  <Card className="relative rounded-2xl border-amber-500/50 bg-gradient-to-b from-amber-500/10 via-card to-card p-2 flex flex-col justify-between shadow-xl shadow-amber-500/5 h-full">
                    <div className="absolute -top-3 right-6">
                      <Badge className="bg-amber-500 text-black font-bold text-xs px-3 py-0.5 shadow-md">
                        RECOMMENDED
                      </Badge>
                    </div>
                    <CardHeader className="space-y-2">
                      <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 w-fit text-xs font-semibold">
                        <Crown className="h-3 w-3 mr-1 text-amber-500 inline" /> PRO Member
                      </Badge>
                      <CardTitle className="font-display text-2xl font-bold">Resource Bot PRO</CardTitle>
                      <CardDescription className="text-xs">Unrestricted agent capabilities for researchers and power users.</CardDescription>
                      <div className="pt-4 flex items-baseline gap-1">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={billingCycle}
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            className="font-display text-4xl font-extrabold text-amber-500"
                          >
                            {billingCycle === "monthly" ? "$12.00" : "$9.60"}
                          </motion.span>
                        </AnimatePresence>
                        <span className="text-xs text-muted-foreground">
                          / month {billingCycle === "yearly" ? "(billed $115.20/yr)" : ""}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4 text-xs">
                      <div className="flex items-center gap-2 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>Priority 70B+ Qwen 2.5 & Llama 3.3 model routing</span>
                      </div>
                      <div className="flex items-center gap-2 font-medium text-foreground">
                        <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>Continuous Hands-Free Live Voice Calls with Human Bot Voices</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>File attachment analysis (PDFs, TXT, code files)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>3D Maps with terrain, building & transit layers</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>Instant UK Bin schedule cards & reminders</span>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-6">
                      <Button
                        className="w-full font-bold shadow-lg bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-600 hover:to-amber-700 transition-all"
                        onClick={() => setShowCheckout(!showCheckout)}
                      >
                        <Zap className="h-4 w-4 fill-current mr-1.5" />
                        {showCheckout ? "Close Payment Form" : `Activate PRO (${billingCycle === "yearly" ? "$115.20/yr" : "$12/mo"})`}
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              </div>

              {/* Embedded Checkout / Signup Form */}
              <AnimatePresence>
                {showCheckout && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="max-w-2xl mx-auto overflow-hidden"
                  >
                    <Card className="border-amber-500/50 bg-card/90 backdrop-blur-xl p-4 sm:p-6 shadow-2xl">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle className="font-display text-xl font-bold flex items-center gap-2">
                          <CreditCard className="h-5 w-5 text-amber-500" /> Complete Upgrade to Resource Bot PRO
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Enter payment info below for instant subscription activation.
                        </CardDescription>
                      </CardHeader>
                      <form onSubmit={handleCheckoutSubmit} className="space-y-4 pt-2">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-muted-foreground" /> Cardholder Name
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Jane Doe"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value)}
                            className="w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" /> Card Number
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="4242 •••• •••• 4242"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-muted-foreground" /> Expiry (MM/YY)
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="12/28"
                              value={cardExp}
                              onChange={(e) => setCardExp(e.target.value)}
                              className="w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                              <Lock className="h-3.5 w-3.5 text-muted-foreground" /> CVC Code
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="123"
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value)}
                              className="w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-1 pt-1">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Billing Receipt Email
                          </label>
                          <input
                            type="email"
                            placeholder="researcher@example.com"
                            value={billingEmail}
                            onChange={(e) => setBillingEmail(e.target.value)}
                            className="w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                          />
                        </div>

                        <div className="pt-3">
                          <Button
                            type="submit"
                            className="w-full font-bold bg-amber-500 hover:bg-amber-600 text-black h-10 rounded-xl"
                          >
                            <Zap className="h-4 w-4 fill-black mr-2" />
                            Complete Activation & Upgrade ({billingCycle === "yearly" ? "$115.20 Total" : "$12.00"})
                          </Button>
                        </div>
                      </form>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Guarantee Footer */}
              <div className="rounded-2xl border border-border bg-card/40 p-6 text-center max-w-2xl mx-auto space-y-2">
                <p className="text-xs font-semibold text-foreground">Instant Activation & Cancel Anytime</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your PRO status is immediately reflected across all sessions. Store settings locally or sync securely with your account.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}

