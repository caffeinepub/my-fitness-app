import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Loader2,
  LogOut,
  Scale,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import {
  useCreateCheckoutSession,
  useGetTodayLogs,
  useIsSubscribed,
  useLogWorkout,
  useStripeSessionStatus,
} from "./hooks/useQueries";

const queryClient = new QueryClient();

const EXERCISES = ["Pushups", "Running", "Cycling", "Squats", "Plank"] as const;

type BMIResult = {
  value: number;
  category: string;
  color: string;
};

function getBMICategory(bmi: number): { category: string; color: string } {
  if (bmi < 18.5) return { category: "Underweight", color: "text-blue-400" };
  if (bmi < 25) return { category: "Normal", color: "text-primary" };
  if (bmi < 30) return { category: "Overweight", color: "text-yellow-400" };
  return { category: "Obese", color: "text-destructive" };
}

// ─── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen() {
  const { login, isLoggingIn } = useInternetIdentity();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.82 0.18 140 / 0.12) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: "oklch(0.82 0.18 140 / 0.2)" }}
      />

      <div className="w-full max-w-md animate-fade-up">
        {/* Logo */}
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-5 animate-pulse-ring"
            style={{
              background: "oklch(0.82 0.18 140 / 0.15)",
              border: "1px solid oklch(0.82 0.18 140 / 0.3)",
            }}
          >
            <Dumbbell className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-display text-4xl font-bold text-foreground tracking-tight">
            FitPro
          </h1>
          <p className="text-muted-foreground mt-2 text-base">
            Your personal fitness companion
          </p>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {[
            { icon: Scale, label: "BMI Tracking" },
            { icon: Dumbbell, label: "Workouts" },
            { icon: Target, label: "Daily Goals" },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
              style={{
                background: "oklch(0.22 0.012 260)",
                border: "1px solid oklch(0.28 0.015 260)",
                color: "oklch(0.85 0.006 80)",
              }}
            >
              <Icon
                className="w-3 h-3"
                style={{ color: "oklch(0.82 0.18 140)" }}
              />
              {label}
            </span>
          ))}
        </div>

        {/* Login card */}
        <div
          className="rounded-2xl p-8"
          style={{
            background: "oklch(0.18 0.01 260)",
            border: "1px solid oklch(0.28 0.015 260)",
            boxShadow: "0 0 40px oklch(0 0 0 / 0.4)",
          }}
        >
          <h2 className="font-display text-xl font-semibold text-foreground mb-2">
            Sign in to continue
          </h2>
          <p className="text-muted-foreground text-sm mb-6">
            Connect securely with Internet Identity — no password required.
          </p>

          <Button
            data-ocid="auth.primary_button"
            onClick={login}
            disabled={isLoggingIn}
            className="w-full h-12 text-base font-semibold rounded-xl"
            style={{
              background: "oklch(0.82 0.18 140)",
              color: "oklch(0.1 0.005 260)",
            }}
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                Sign In
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center mt-4">
            Powered by Internet Identity — your keys, your data.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Paywall Screen ──────────────────────────────────────────────────────────
function PaywallScreen({ principal }: { principal: string }) {
  const [checkingSession, setCheckingSession] = useState(false);
  const createCheckout = useCreateCheckoutSession();

  // Check for session_id return from Stripe
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get("session_id");

  const { data: stripeStatus } = useStripeSessionStatus(sessionId);
  const { data: isSubscribed, refetch: refetchSubscription } =
    useIsSubscribed(principal);

  // When Stripe says completed, re-check subscription
  useEffect(() => {
    if (stripeStatus?.__kind__ === "completed") {
      setCheckingSession(true);
      refetchSubscription().finally(() => setCheckingSession(false));
      // Clean URL
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [stripeStatus, refetchSubscription]);

  if (isSubscribed) return null; // parent will re-render

  const handleSubscribe = async () => {
    try {
      const successUrl = `${window.location.origin}?session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = window.location.origin;
      const url = await createCheckout.mutateAsync({ successUrl, cancelUrl });
      window.location.href = url;
    } catch {
      toast.error("Failed to start checkout. Please try again.");
    }
  };

  const features = [
    {
      icon: Scale,
      label: "BMI Calculator",
      desc: "Track your body mass index",
    },
    {
      icon: Dumbbell,
      label: "Workout Tracker",
      desc: "Log any exercise session",
    },
    {
      icon: Target,
      label: "Daily Goals",
      desc: "Set and crush calorie targets",
    },
    {
      icon: BarChart3,
      label: "Progress Logs",
      desc: "Review today's sessions",
    },
    {
      icon: Activity,
      label: "Calorie Tracking",
      desc: "Monitor calories burned",
    },
    { icon: Sparkles, label: "More coming", desc: "New features every month" },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 90% 55% at 50% -5%, oklch(0.82 0.18 140 / 0.1) 0%, transparent 65%)",
        }}
      />

      <div className="w-full max-w-lg animate-fade-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-5"
            style={{
              background: "oklch(0.82 0.18 140 / 0.15)",
              border: "1px solid oklch(0.82 0.18 140 / 0.3)",
              color: "oklch(0.82 0.18 140)",
            }}
          >
            <Sparkles className="w-3 h-3" />
            Pro Access
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
            Unlock your full
            <br />
            <span style={{ color: "oklch(0.82 0.18 140)" }}>
              fitness potential
            </span>
          </h1>
          <p className="text-muted-foreground mt-3 text-sm">
            Everything you need to train smarter, stay consistent, and see real
            results.
          </p>
        </div>

        {/* Pricing card */}
        <div
          className="rounded-2xl p-8 mb-4"
          style={{
            background: "oklch(0.18 0.01 260)",
            border: "1px solid oklch(0.28 0.015 260)",
            boxShadow: "0 0 60px oklch(0 0 0 / 0.5)",
          }}
        >
          {/* Price */}
          <div className="flex items-end gap-2 mb-6">
            <span className="font-display text-5xl font-bold text-foreground">
              $4.99
            </span>
            <span className="text-muted-foreground text-sm mb-2">/ month</span>
            <span
              className="ml-auto text-xs font-semibold px-2 py-1 rounded-full"
              style={{
                background: "oklch(0.82 0.18 140 / 0.15)",
                color: "oklch(0.82 0.18 140)",
              }}
            >
              Cancel anytime
            </span>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {features.map(({ icon: Icon, label, desc }) => (
              <div
                key={label}
                className="flex items-start gap-3 p-3 rounded-xl"
                style={{ background: "oklch(0.22 0.012 260)" }}
              >
                <div
                  className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center mt-0.5"
                  style={{ background: "oklch(0.82 0.18 140 / 0.15)" }}
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: "oklch(0.82 0.18 140)" }}
                  />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          {checkingSession ? (
            <div
              data-ocid="paywall.loading_state"
              className="w-full h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-medium"
              style={{
                background: "oklch(0.22 0.012 260)",
                color: "oklch(0.82 0.18 140)",
              }}
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              Confirming payment...
            </div>
          ) : (
            <Button
              data-ocid="paywall.primary_button"
              onClick={handleSubscribe}
              disabled={createCheckout.isPending}
              className="w-full h-12 text-base font-semibold rounded-xl shadow-glow"
              style={{
                background: "oklch(0.82 0.18 140)",
                color: "oklch(0.1 0.005 260)",
              }}
            >
              {createCheckout.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Redirecting...
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4 mr-2" />
                  Subscribe Now — $4.99/mo
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          )}

          <p className="text-xs text-muted-foreground text-center mt-3">
            Secure payment via Stripe · Cancel anytime
          </p>
        </div>

        {/* Guarantee */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2
            className="w-3.5 h-3.5"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
          30-day money-back guarantee
        </div>
      </div>
    </div>
  );
}

// ─── BMI Calculator ──────────────────────────────────────────────────────────
function BMICalculator() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [result, setResult] = useState<BMIResult | null>(null);

  const handleCalculate = () => {
    const w = Number.parseFloat(weight);
    const h = Number.parseFloat(height);
    if (!w || !h || h <= 0) {
      toast.error("Please enter valid weight and height.");
      return;
    }
    const bmi = w / (h / 100) ** 2;
    const { category, color } = getBMICategory(bmi);
    setResult({ value: Math.round(bmi * 100) / 100, category, color });
  };

  return (
    <section
      id="bmi"
      className="rounded-2xl p-6"
      style={{
        background: "oklch(0.18 0.01 260)",
        border: "1px solid oklch(0.28 0.015 260)",
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "oklch(0.82 0.18 140 / 0.15)" }}
        >
          <Scale
            className="w-4 h-4"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            BMI Calculator
          </h2>
          <p className="text-xs text-muted-foreground">
            Calculate your body mass index
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="bmi-name"
            className="text-xs text-muted-foreground uppercase tracking-wide"
          >
            Name
          </Label>
          <Input
            id="bmi-name"
            data-ocid="bmi.input"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="bmi-age"
            className="text-xs text-muted-foreground uppercase tracking-wide"
          >
            Age
          </Label>
          <Input
            id="bmi-age"
            type="number"
            min={1}
            max={100}
            placeholder="25"
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="bmi-weight"
            className="text-xs text-muted-foreground uppercase tracking-wide"
          >
            Weight (kg)
          </Label>
          <Input
            id="bmi-weight"
            data-ocid="bmi.weight_input"
            type="number"
            placeholder="70"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="bmi-height"
            className="text-xs text-muted-foreground uppercase tracking-wide"
          >
            Height (cm)
          </Label>
          <Input
            id="bmi-height"
            data-ocid="bmi.height_input"
            type="number"
            placeholder="175"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </div>
      </div>

      <Button
        data-ocid="bmi.submit_button"
        onClick={handleCalculate}
        className="w-full"
        style={{
          background: "oklch(0.82 0.18 140)",
          color: "oklch(0.1 0.005 260)",
        }}
      >
        Calculate BMI
      </Button>

      {result && (
        <div
          data-ocid="bmi.success_state"
          className="mt-4 p-4 rounded-xl flex items-center justify-between"
          style={{
            background: "oklch(0.22 0.012 260)",
            border: "1px solid oklch(0.28 0.015 260)",
          }}
        >
          <div>
            {name && (
              <p className="text-xs text-muted-foreground mb-1">Hey, {name}!</p>
            )}
            <p className="text-foreground text-sm">Your BMI</p>
            <p className={`font-display text-3xl font-bold ${result.color}`}>
              {result.value}
            </p>
          </div>
          <div
            className="text-right px-4 py-2 rounded-lg"
            style={{ background: "oklch(0.18 0.01 260)" }}
          >
            <p className={`font-semibold text-sm ${result.color}`}>
              {result.category}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Workout Tracker ─────────────────────────────────────────────────────────
function WorkoutTracker({ session }: { session: string }) {
  const [exercise, setExercise] = useState("Pushups");
  const [minutes, setMinutes] = useState(30);
  const [lastLogged, setLastLogged] = useState<{
    exercise: string;
    calories: number;
  } | null>(null);
  const logWorkout = useLogWorkout(session);
  const calories = minutes * 5;

  const handleLog = async () => {
    try {
      await logWorkout.mutateAsync({ exercise, minutes, calories });
      setLastLogged({ exercise, calories });
      toast.success(`Logged ${exercise} — ${calories} cal burned`);
    } catch {
      toast.error("Failed to log workout. Please try again.");
    }
  };

  return (
    <section
      id="workout"
      className="rounded-2xl p-6"
      style={{
        background: "oklch(0.18 0.01 260)",
        border: "1px solid oklch(0.28 0.015 260)",
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "oklch(0.82 0.18 140 / 0.15)" }}
        >
          <Dumbbell
            className="w-4 h-4"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Workout Tracker
          </h2>
          <p className="text-xs text-muted-foreground">
            Log your exercise session
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
            Exercise
          </Label>
          <Select value={exercise} onValueChange={setExercise}>
            <SelectTrigger data-ocid="workout.select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXERCISES.map((ex) => (
                <SelectItem key={ex} value={ex}>
                  {ex}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">
              Duration
            </Label>
            <span
              className="text-sm font-semibold px-2 py-0.5 rounded-md"
              style={{
                background: "oklch(0.82 0.18 140 / 0.15)",
                color: "oklch(0.82 0.18 140)",
              }}
            >
              {minutes} min
            </span>
          </div>
          <Slider
            data-ocid="workout.input"
            min={0}
            max={120}
            step={5}
            value={[minutes]}
            onValueChange={([v]) => setMinutes(v)}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0</span>
            <span>60</span>
            <span>120</span>
          </div>
        </div>

        <div
          className="flex items-center justify-between p-3 rounded-xl text-sm"
          style={{ background: "oklch(0.22 0.012 260)" }}
        >
          <span className="text-muted-foreground">Est. calories burned</span>
          <span
            className="font-semibold"
            style={{ color: "oklch(0.82 0.18 140)" }}
          >
            {calories} kcal
          </span>
        </div>

        <Button
          data-ocid="workout.submit_button"
          onClick={handleLog}
          disabled={logWorkout.isPending || minutes === 0}
          className="w-full"
          style={{
            background: "oklch(0.82 0.18 140)",
            color: "oklch(0.1 0.005 260)",
          }}
        >
          {logWorkout.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Logging...
            </>
          ) : (
            <>
              <Flame className="w-4 h-4 mr-2" />
              Log Workout
            </>
          )}
        </Button>

        {lastLogged && (
          <div
            data-ocid="workout.success_state"
            className="p-3 rounded-xl text-sm flex items-center gap-2"
            style={{
              background: "oklch(0.82 0.18 140 / 0.1)",
              border: "1px solid oklch(0.82 0.18 140 / 0.25)",
              color: "oklch(0.82 0.18 140)",
            }}
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            Burned <strong>{lastLogged.calories} calories</strong> doing{" "}
            {lastLogged.exercise}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Daily Goal ──────────────────────────────────────────────────────────────
function DailyGoal({ session }: { session: string }) {
  const [goal, setGoal] = useState("");
  const { data: logs } = useGetTodayLogs(session);

  const totalCalories = useMemo(() => {
    if (!logs) return 0;
    return logs.reduce((sum, log) => sum + Number(log.calories), 0);
  }, [logs]);

  const goalNum = Number.parseFloat(goal) || 0;
  const progress =
    goalNum > 0 ? Math.min((totalCalories / goalNum) * 100, 100) : 0;
  const goalMet = goalNum > 0 && totalCalories >= goalNum;

  return (
    <section
      id="goal"
      className="rounded-2xl p-6"
      style={{
        background: "oklch(0.18 0.01 260)",
        border: "1px solid oklch(0.28 0.015 260)",
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "oklch(0.82 0.18 140 / 0.15)" }}
        >
          <Target
            className="w-4 h-4"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Daily Goal
          </h2>
          <p className="text-xs text-muted-foreground">
            Set your calorie burn target
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div
          className="p-4 rounded-xl flex items-center justify-between"
          style={{ background: "oklch(0.22 0.012 260)" }}
        >
          <span className="text-sm text-muted-foreground">Burned today</span>
          <span
            className="font-display text-2xl font-bold"
            style={{ color: "oklch(0.82 0.18 140)" }}
          >
            {totalCalories}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              kcal
            </span>
          </span>
        </div>

        {logs && logs.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Today's sessions
            </p>
            {logs
              .slice()
              .reverse()
              .map((log, i) => (
                <div
                  key={String(log.timestamp)}
                  data-ocid={`goal.item.${i + 1}`}
                  className="flex justify-between items-center text-sm py-2 border-b"
                  style={{ borderColor: "oklch(0.28 0.015 260)" }}
                >
                  <span className="text-foreground">
                    {log.exercise} — {Number(log.minutes)} min
                  </span>
                  <span className="text-muted-foreground">
                    {Number(log.calories)} kcal
                  </span>
                </div>
              ))}
          </div>
        )}

        <div className="space-y-1.5">
          <Label
            htmlFor="goal-input"
            className="text-xs text-muted-foreground uppercase tracking-wide"
          >
            Target (kcal)
          </Label>
          <Input
            id="goal-input"
            data-ocid="goal.input"
            type="number"
            placeholder="e.g. 500"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </div>

        {goalNum > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{Math.round(progress)}% complete</span>
              <span>
                {totalCalories} / {goalNum} kcal
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {goalNum > 0 && goalMet && (
          <div
            data-ocid="goal.success_state"
            className="p-3 rounded-xl text-sm flex items-center gap-2"
            style={{
              background: "oklch(0.82 0.18 140 / 0.1)",
              border: "1px solid oklch(0.82 0.18 140 / 0.25)",
              color: "oklch(0.82 0.18 140)",
            }}
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <strong>Goal completed!</strong> Great work today.
          </div>
        )}

        {goalNum > 0 && !goalMet && (
          <div
            data-ocid="goal.error_state"
            className="p-3 rounded-xl text-sm"
            style={{
              background: "oklch(0.7 0.18 60 / 0.1)",
              border: "1px solid oklch(0.7 0.18 60 / 0.25)",
              color: "oklch(0.85 0.12 75)",
            }}
          >
            💪 Keep going! {goalNum - totalCalories} kcal to go.
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Main Fitness App ────────────────────────────────────────────────────────
function FitnessApp({ principal }: { principal: string }) {
  const { clear } = useInternetIdentity();
  const { data: isSubscribed, isLoading: checkingSubscription } =
    useIsSubscribed(principal);

  const shortPrincipal = `${principal.slice(0, 5)}...${principal.slice(-3)}`;

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center" data-ocid="app.loading_state">
          <Loader2
            className="w-8 h-8 animate-spin mx-auto mb-3"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
          <p className="text-muted-foreground text-sm">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  if (!isSubscribed) {
    return <PaywallScreen principal={principal} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <header
        className="sticky top-0 z-10"
        style={{
          background: "oklch(0.14 0.008 260 / 0.95)",
          borderBottom: "1px solid oklch(0.28 0.015 260)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell
              className="w-5 h-5"
              style={{ color: "oklch(0.82 0.18 140)" }}
            />
            <span className="font-display font-bold text-foreground text-lg">
              FitPro
            </span>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium hidden sm:inline-block"
              style={{
                background: "oklch(0.82 0.18 140 / 0.15)",
                color: "oklch(0.82 0.18 140)",
              }}
            >
              Pro
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden sm:inline">
              {shortPrincipal}
            </span>
            <Button
              data-ocid="nav.secondary_button"
              variant="ghost"
              size="sm"
              onClick={clear}
              className="text-muted-foreground hover:text-foreground h-8"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div className="mb-2">
          <h1 className="font-display text-2xl font-bold text-foreground">
            Your Dashboard
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track workouts, goals, and body metrics.
          </p>
        </div>
        <BMICalculator />
        <WorkoutTracker session={principal} />
        <DailyGoal session={principal} />
      </main>

      <footer className="text-center py-6 text-xs text-muted-foreground">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          className="underline hover:text-foreground"
          target="_blank"
          rel="noopener noreferrer"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}

// ─── App Shell ───────────────────────────────────────────────────────────────
function AppShell() {
  const { identity, isInitializing } = useInternetIdentity();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center" data-ocid="app.loading_state">
          <Loader2
            className="w-8 h-8 animate-spin mx-auto mb-3"
            style={{ color: "oklch(0.82 0.18 140)" }}
          />
          <p className="text-muted-foreground text-sm">Initializing...</p>
        </div>
      </div>
    );
  }

  if (!identity) {
    return <LoginScreen />;
  }

  const principal = identity.getPrincipal().toString();
  return <FitnessApp principal={principal} />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
      <Toaster />
    </QueryClientProvider>
  );
}
