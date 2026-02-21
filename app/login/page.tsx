"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

// IEEE-ish palette + "Eya touch"
const BRAND = {
  ieeeBlue: "#00629B",
  deepNavy: "#0B1F3A",
  cyan: "#00B5E2",
  softBg: "#F6F8FB",
  text: "#0F172A",
};

type Mode = "login" | "signup" | "reset";

export default function AuthPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const title = useMemo(() => {
    if (mode === "login") return "IEEE Access";
    if (mode === "signup") return "Create your IEEE account";
    return "Reset your password";
  }, [mode]);

  const subtitle = useMemo(() => {
    if (mode === "login") return "Welcome back ✨";
    if (mode === "signup") return "Join the dashboard in one minute.";
    return "We’ll email you a secure reset link.";
  }, [mode]);

  const canSubmit = useMemo(() => {
    const okEmail = email.trim().length > 5 && email.includes("@");
    if (mode === "reset") return okEmail && !loading;
    const okPass = password.length >= 6;
    return okEmail && okPass && !loading;
  }, [email, password, loading, mode]);

  const setError = (text: string) => setMsg({ type: "err", text });
  const setOk = (text: string) => setMsg({ type: "ok", text });

  // ✅ LOGIN (with debug)
  const signIn = async () => {
    setMsg(null);
    setLoading(true);

    const trimmedEmail = email.trim();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    // ✅ debug
    console.log("LOGIN RESULT:", { data, error });
    if (error) alert(error.message);

    setLoading(false);

    if (error) return setError("❌ " + error.message);

    router.replace("/dashboard");
  };

  // ✅ SIGNUP
  const signUp = async () => {
    setMsg(null);
    setLoading(true);

    const trimmedEmail = email.trim();

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      // options: { emailRedirectTo: `${location.origin}/auth/callback` } // optional
    });

    console.log("SIGNUP RESULT:", { data, error });

    setLoading(false);

    if (error) return setError("❌ " + error.message);

    // ⚠️ If email confirmation is enabled, user must confirm email before login
    setOk("✅ Account created — check your email (if confirmation is enabled), then log in.");
    setMode("login");
  };

  // ✅ RESET PASSWORD
  const resetPassword = async () => {
    setMsg(null);
    setLoading(true);

    const trimmedEmail = email.trim();

    // ✅ Better for prod: NEXT_PUBLIC_SITE_URL=https://your-domain.vercel.app
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const { data, error } = await supabase.auth.resetPasswordForEmail(
      trimmedEmail,
      {
        redirectTo: `${siteUrl}/update-password`,
      }
    );

    console.log("RESET RESULT:", { data, error });

    setLoading(false);

    if (error) return setError("❌ " + error.message);

    setOk("📩 Check your email to reset your password.");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    if (mode === "login") return signIn();
    if (mode === "signup") return signUp();
    return resetPassword();
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        background:
          "radial-gradient(1200px circle at 10% 10%, rgba(0,181,226,.10), transparent 45%)," +
          "radial-gradient(900px circle at 90% 20%, rgba(0,98,155,.12), transparent 40%)," +
          `linear-gradient(180deg, ${BRAND.softBg} 0%, #ffffff 100%)`,
      }}
    >
      <div className="w-full max-w-md">
        {/* Top badge */}
        <div className="mb-5 flex items-center justify-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border bg-white/70 px-4 py-2 shadow-sm"
            style={{ borderColor: "rgba(2,6,23,.08)" }}
          >
            {/* (optional) put a small label here */}
          </div>
        </div>

        <div className="rounded-3xl border bg-white/80 p-7 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1
                  className="text-2xl font-semibold tracking-tight"
                  style={{ color: BRAND.text }}
                >
                  {title}
                </h1>
                <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
              </div>

              {/* Logo-ish mark */}
              <div className="relative mt-1 h-10 w-10">
                <div
                  className="absolute inset-0 rounded-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                    boxShadow: "0 10px 25px rgba(0,98,155,.25)",
                  }}
                />
                <div className="absolute inset-[2px] rounded-2xl bg-white/90" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="text-sm font-extrabold"
                    style={{ color: BRAND.ieeeBlue }}
                  >
                    IEEE
                  </span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">
              <Tab
                active={mode === "login"}
                onClick={() => setMode("login")}
                label="Login"
              />
              <Tab
                active={mode === "signup"}
                onClick={() => setMode("signup")}
                label="Sign up"
              />
              <Tab
                active={mode === "reset"}
                onClick={() => setMode("reset")}
                label="Reset"
              />
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            {/* Email */}
            <Field label="Email" hint="Use your IEEE email if available">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  @
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="@ieee.org"
                  className="w-full rounded-2xl border bg-white px-9 py-3 text-sm outline-none transition focus:ring-4"
                  style={{
                    borderColor: "rgba(2,6,23,.10)",
                  }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>

            {/* Password */}
            {mode !== "reset" && (
              <Field
                label="Password"
                hint={mode === "signup" ? "Min 6 characters" : "Your secure key"}
              >
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    placeholder="••••••••"
                    className="w-full rounded-2xl border bg-white px-4 py-3 pr-12 text-sm outline-none transition focus:ring-4"
                    style={{
                      borderColor: "rgba(2,6,23,.10)",
                    }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </Field>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={!canSubmit}
              className="group relative w-full overflow-hidden rounded-2xl py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                boxShadow: "0 14px 28px rgba(0,98,155,.22)",
              }}
            >
              <span className="relative z-10">
                {loading
                  ? "Please wait…"
                  : mode === "login"
                  ? "Log in"
                  : mode === "signup"
                  ? "Create account"
                  : "Send reset email"}
              </span>
              <span
                className="absolute inset-0 opacity-0 transition group-hover:opacity-100"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(0,181,226,1), rgba(0,98,155,1))",
                }}
              />
            </button>

            {/* Message */}
            {msg && (
              <div
                className="rounded-2xl border px-4 py-3 text-sm"
                style={{
                  borderColor:
                    msg.type === "ok"
                      ? "rgba(34,197,94,.35)"
                      : "rgba(239,68,68,.35)",
                  background:
                    msg.type === "ok"
                      ? "rgba(34,197,94,.07)"
                      : "rgba(239,68,68,.07)",
                  color: msg.type === "ok" ? "#166534" : "#991B1B",
                }}
              >
                {msg.text}
              </div>
            )}

            {/* Bottom links */}
            <div className="pt-2 text-sm">
              {mode === "login" && (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="font-semibold text-slate-700 hover:underline"
                  >
                    New here? Create account
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("reset")}
                    className="font-semibold"
                    style={{ color: BRAND.ieeeBlue }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {mode !== "login" && (
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="font-semibold text-slate-700 hover:underline"
                >
                  ← Back to login
                </button>
              )}
            </div>

            {/* Tiny footer */}
            <div className="pt-1 text-center text-xs text-slate-500">
              Built with <span className="font-semibold">Love</span>
            </div>
          </form>
        </div>
      </div>

      {/* Focus ring color */}
      <style jsx global>{`
        input:focus {
          border-color: rgba(0, 98, 155, 0.45) !important;
          box-shadow: 0 0 0 4px rgba(0, 181, 226, 0.16) !important;
        }
      `}</style>
    </div>
  );
}

function Tab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl px-3 py-2 text-xs font-semibold transition"
      style={{
        background: active ? "white" : "transparent",
        color: active ? "#0B1F3A" : "rgba(15,23,42,.75)",
        boxShadow: active ? "0 8px 18px rgba(2,6,23,.06)" : "none",
      }}
    >
      {label}
    </button>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
      </div>
      {children}
    </div>
  );
}