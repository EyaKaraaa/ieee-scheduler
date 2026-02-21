"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureProfile, Profile } from "@/lib/ensureProfile";
export const dynamic = "force-dynamic";
type ReqRow = {
  id: string;
  created_at: string;
  created_by: string;
  group_name: string | null;
  chapter_name: string | null;
  post_type: string | null;
  description: string | null;
  proposed_datetime: string | null;
  admin_final_datetime: string | null;
  status: string | null;
};

const BRAND = {
  ieeeBlue: "#00629B",
  softBg: "#F6F8FB",
};

function fmt(dt: string | null) {
  if (!dt) return "—";
  return new Date(dt).toLocaleString();
}

function statusMeta(s?: string | null) {
  const v = (s ?? "pending").toLowerCase();
  if (v === "approved") return { label: "approved", bg: "rgba(34,197,94,.10)", text: "#166534" };
  if (v === "rejected") return { label: "rejected", bg: "rgba(239,68,68,.10)", text: "#991B1B" };
  if (v === "cancelled") return { label: "cancelled", bg: "rgba(234,179,8,.12)", text: "#854D0E" };
  if (v === "deleted") return { label: "deleted", bg: "rgba(2,6,23,.06)", text: "#334155" };
  return { label: "pending", bg: "rgba(0,98,155,.08)", text: "#0B1F3A" };
}

export default function RequestsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rows, setRows] = useState<ReqRow[]>([]);
  const [msg, setMsg] = useState<{ type: "err" | "ok"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setMsg(null);
    setLoading(true);

    const prof = await ensureProfile();
    if (!prof) return router.replace("/login");
    setProfile(prof);

    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return router.replace("/login");

    let q = supabase
      .from("post_requests")
      .select(
        "id,created_at,created_by,group_name,chapter_name,post_type,description,proposed_datetime,admin_final_datetime,status"
      )
      .order("created_at", { ascending: false })
      .neq("status", "deleted"); // ✅ hide deleted

    if (prof.role !== "admin") q = q.eq("created_by", user.id);

    const { data, error } = await q;
    if (error) setMsg({ type: "err", text: `❌ ${error.message}` });

    setRows((data as ReqRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ Cancel (webmaster only, pending only)
  const cancelRequest = async (r: ReqRow) => {
    if (!confirm("Cancel this request?")) return;

    try {
      setBusyId(r.id);

      const { error } = await supabase
        .from("post_requests")
        .update({
          status: "cancelled",
          needs_action_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", r.id);

      if (error) throw error;

      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "cancelled" } : x)));
      setMsg({ type: "ok", text: "✅ Request cancelled." });
    } catch (e: any) {
      setMsg({ type: "err", text: `❌ ${e?.message ?? "Error cancelling request"}` });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="p-8 text-slate-600">Loading...</div>;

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
      <div className="mx-auto w-full max-w-6xl py-8">
        <div className="rounded-3xl border bg-white/80 p-6 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
                IEEE
              </div>
              <div>
                <h1 className="text-xl font-semibold text-slate-900">Requests</h1>
                <p className="text-sm text-slate-600">
                  {profile?.role === "admin" ? "Admin: all requests" : "Webmaster: your requests"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => router.push("/request/new")}
                className="rounded-2xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
                style={{
                  background: "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                  boxShadow: "0 14px 28px rgba(0,98,155,.18)",
                }}
              >
                + New
              </button>

              {profile?.role === "admin" && (
                <button
                  onClick={() => router.push("/admin")}
                  className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                >
                  Admin Panel
                </button>
              )}

              <button
                onClick={() => router.push("/dashboard")}
                className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                style={{ borderColor: "rgba(2,6,23,.10)" }}
              >
                ← Back
              </button>
            </div>
          </div>

          {msg && (
            <div
              className="mt-5 rounded-2xl border px-4 py-3 text-sm"
              style={{
                borderColor: msg.type === "ok" ? "rgba(34,197,94,.35)" : "rgba(239,68,68,.35)",
                background: msg.type === "ok" ? "rgba(34,197,94,.07)" : "rgba(239,68,68,.07)",
                color: msg.type === "ok" ? "#166534" : "#991B1B",
              }}
            >
              {msg.text}
            </div>
          )}

          <div className="mt-6 space-y-3">
            {rows.length === 0 && (
              <div className="rounded-2xl border bg-white p-6 text-slate-600" style={{ borderColor: "rgba(2,6,23,.10)" }}>
                No requests yet.
              </div>
            )}

            {rows.map((r) => {
              const st = statusMeta(r.status);
              const canCancel = profile?.role !== "admin" && (r.status ?? "pending") === "pending";
              const busy = busyId === r.id;

              return (
                <div key={r.id} className="rounded-2xl border bg-white p-5 shadow-sm" style={{ borderColor: "rgba(2,6,23,.10)" }}>
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{r.group_name ?? "—"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sm font-semibold text-slate-900">{r.chapter_name ?? "—"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="rounded-full border bg-white px-2.5 py-1 text-xs font-semibold text-slate-700" style={{ borderColor: "rgba(2,6,23,.10)" }}>
                          {r.post_type ?? "—"}
                        </span>

                        <span className="ml-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ background: st.bg, color: st.text }}>
                          {st.label}
                        </span>
                      </div>

                      {r.description ? (
                        <div className="mt-2 text-sm text-slate-700 whitespace-pre-wrap">{r.description}</div>
                      ) : null}

                      <div className="mt-3 text-xs text-slate-500">
                        Proposed: <span className="font-semibold text-slate-700">{fmt(r.proposed_datetime)}</span>
                        <span className="mx-2 text-slate-300">•</span>
                        Final: <span className="font-semibold text-slate-700">{fmt(r.admin_final_datetime)}</span>
                      </div>

                      <div className="mt-2 text-xs text-slate-500">Created: {fmt(r.created_at)}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/requests/${r.id}`)}
                        className="rounded-2xl border bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        style={{ borderColor: "rgba(2,6,23,.10)" }}
                      >
                        Open →
                      </button>

                      {canCancel && (
                        <button
                          onClick={() => cancelRequest(r)}
                          disabled={busy}
                          className="rounded-2xl border bg-white px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                          style={{ borderColor: "rgba(234,179,8,.30)" }}
                        >
                          {busy ? "..." : "Cancel"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}