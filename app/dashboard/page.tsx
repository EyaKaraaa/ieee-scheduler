"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureProfile, Profile } from "@/lib/ensureProfile";


const BRAND = {
  ieeeBlue: "#00629B",
  deepNavy: "#0B1F3A",
  cyan: "#00B5E2",
  softBg: "#F6F8FB",
  text: "#0F172A",
};

export default function DashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  const initials = useMemo(() => {
    const mail = profile?.email || "";
    const name = mail.split("@")[0]?.trim();
    if (!name) return "IEEE";
    const parts = name.split(/[._-]+/).filter(Boolean);
    const a = parts[0]?.[0]?.toUpperCase() ?? "I";
    const b = parts[1]?.[0]?.toUpperCase() ?? "E";
    const k = parts[2]?.[0]?.toUpperCase() ?? "E";
    const l = parts[3]?.[0]?.toUpperCase() ?? "E";
    return a+( b+ k+l).slice(0, 2);
  }, [profile?.email]);

 useEffect(() => {
  const run = async () => {
    setLoading(true);

    // 1) ✅ check session first (this never needs profiles table)
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    console.log("DASHBOARD SESSION:", sessionData, sessionErr);

    if (!sessionData.session) {
      router.replace("/login");
      return;
    }

    // 2) ✅ now ensure profile (can fail because of RLS/table issues)
    try {
      const prof = await ensureProfile();
      console.log("ENSURE PROFILE:", prof);

      if (!prof) {
        // fallback minimal profile from session (so dashboard still opens)
        setProfile({
          id: sessionData.session.user.id,
          email: sessionData.session.user.email ?? "",
          role: "webmaster", // default role (بدّلها كيف تحب)
        } as any);
      } else {
        setProfile(prof);
      }
    } catch (e) {
      console.log("ENSURE PROFILE ERROR:", e);

      // fallback profile so you don't get stuck
      setProfile({
        id: sessionData.session.user.id,
        email: sessionData.session.user.email ?? "",
        role: "webmaster",
      } as any);
    }

    setLoading(false);
  };

  run();
}, [router]);

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (loading) {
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
        <div className="w-full max-w-md rounded-3xl border bg-white/80 p-7 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          <div className="flex items-center gap-3">
            <div
              className="h-10 w-10 rounded-2xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
              }}
            />
            <div className="flex-1">
              <div className="h-3 w-40 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-24 rounded bg-slate-200" />
            </div>
          </div>
          <div className="mt-6 h-10 w-full rounded-2xl bg-slate-200" />
          <div className="mt-3 h-10 w-full rounded-2xl bg-slate-200" />
          <div className="mt-3 h-10 w-full rounded-2xl bg-slate-200" />
          <div className="mt-6 text-center text-xs text-slate-500">
            Loading dashboard…
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen px-4"
      style={{
        background:
          "radial-gradient(1200px circle at 10% 10%, rgba(0,181,226,.10), transparent 45%)," +
          "radial-gradient(900px circle at 90% 20%, rgba(0,98,155,.12), transparent 40%)," +
          `linear-gradient(180deg, ${BRAND.softBg} 0%, #ffffff 100%)`,
      }}
    >
      <div className="mx-auto w-full max-w-5xl py-8">
        {/* Top badge */}
        <div className="mb-5 flex items-center justify-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border bg-white/70 px-4 py-2 shadow-sm"
            style={{ borderColor: "rgba(2,6,23,.08)" }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
              }}
            />
            <span className="text-xs font-semibold text-slate-700">
              IEEE • Dashboard 
            </span>
          </div>
        </div>

        <div className="rounded-3xl border bg-white/80 p-6 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          {/* Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative h-12 w-12">
                <div
                  className="absolute inset-0 rounded-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                    boxShadow: "0 10px 25px rgba(0,98,155,.22)",
                  }}
                />
                <div className="absolute inset-[2px] rounded-2xl bg-white/90" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
              IEEE
            </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1
                    className="text-xl font-semibold tracking-tight"
                    style={{ color: BRAND.text }}
                  >
                    Dashboard
                  </h1>
                  {profile?.role === "admin" && (
                    <span
                      className="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        borderColor: "rgba(0,98,155,.25)",
                        background: "rgba(0,98,155,.06)",
                        color: BRAND.deepNavy,
                      }}
                    >
                      Admin
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600">{profile?.email}</p>
              </div>
            </div>

            <button
              onClick={logout}
              className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              style={{ borderColor: "rgba(2,6,23,.10)" }}
            >
              Sign out
            </button>
          </div>

          {/* Quick actions */}
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <ActionCard
              title="New Request"
              desc="Create a new submission"
              icon="➕"
              accent="cyan"
              onClick={() => router.push("/request/new")}
            />
            <ActionCard
              title="Requests"
              desc="View & track all requests"
              icon="📋"
              accent="blue"
              onClick={() => router.push("/request")}
            />
            {profile?.role === "admin" && (
              <ActionCard
                title="Admin Panel"
                desc="Manage users & approvals"
                icon="🛠"
                accent="navy"
                onClick={() => router.push("/admin")}
              />
            )}
          </div>

          {/* Footer note */}
          <div className="mt-6 text-center text-xs text-slate-500">
            Secured by Supabase 
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionCard({
  title,
  desc,
  icon,
  accent,
  onClick,
}: {
  title: string;
  desc: string;
  icon: string;
  accent: "cyan" | "blue" | "navy";
  onClick: () => void;
}) {
  const accentStyle =
    accent === "cyan"
      ? {
          borderColor: "rgba(0,181,226,.35)",
          bg: "rgba(0,181,226,.08)",
          dot: "linear-gradient(135deg, rgba(0,181,226,1), rgba(0,98,155,1))",
        }
      : accent === "blue"
      ? {
          borderColor: "rgba(0,98,155,.30)",
          bg: "rgba(0,98,155,.07)",
          dot: "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
        }
      : {
          borderColor: "rgba(11,31,58,.25)",
          bg: "rgba(11,31,58,.06)",
          dot: "linear-gradient(135deg, rgba(11,31,58,1), rgba(0,98,155,1))",
        };

  return (
    <button
      onClick={onClick}
      className="group rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      style={{ borderColor: "rgba(2,6,23,.10)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">{icon}</span>
            <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">{desc}</p>
        </div>

        <div
          className="h-10 w-10 rounded-2xl border"
          style={{
            borderColor: accentStyle.borderColor,
            background: accentStyle.bg,
          }}
        >
          <div className="flex h-full w-full items-center justify-center">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: accentStyle.dot }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600 group-hover:text-slate-800">
          Open
        </span>
        <span className="text-xs text-slate-400 group-hover:text-slate-600">
          →
        </span>
      </div>
    </button>
  );
}