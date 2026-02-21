"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureProfile, Profile } from "@/lib/ensureProfile";
export const dynamic = "force-dynamic";
type ReqRow = {
  id: string;
  group_name: string | null;
  chapter_name: string | null;
  post_type: string | null;
  description: string | null;
  proposed_datetime: string | null;
  admin_final_datetime: string | null;
  status: string | null;
  created_at: string | null;
  created_by: string;
};

const BRAND = {
  ieeeBlue: "#00629B",
  softBg: "#F6F8FB",
};

function fmt(dt: string | null) {
  if (!dt) return "-";
  return new Date(dt).toLocaleString();
}

function statusStyle(s?: string | null) {
  const v = (s ?? "pending").toLowerCase();
  if (v === "approved") return { bg: "rgba(34,197,94,.10)", text: "#166534", label: "approved" };
  if (v === "rejected") return { bg: "rgba(239,68,68,.10)", text: "#991B1B", label: "rejected" };
  if (v === "cancelled") return { bg: "rgba(234,179,8,.12)", text: "#854D0E", label: "cancelled" };
  if (v === "deleted") return { bg: "rgba(2,6,23,.06)", text: "#334155", label: "deleted" };
  return { bg: "rgba(0,98,155,.08)", text: "#0B1F3A", label: "pending" };
}

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rows, setRows] = useState<ReqRow[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [adminNote, setAdminNote] = useState<Record<string, string>>({});
  const [finalDT, setFinalDT] = useState<Record<string, string>>({});
  const [showDeleted, setShowDeleted] = useState(false);

  useEffect(() => {
    const run = async () => {
      const prof = await ensureProfile();
      if (!prof) {
        router.replace("/login");
        return;
      }
      if (prof.role !== "admin") {
        router.replace("/dashboard");
        return;
      }
      setProfile(prof);

      const q = supabase
        .from("post_requests")
        .select(
          "id,group_name,chapter_name,post_type,description,proposed_datetime,admin_final_datetime,status,created_at,created_by"
        )
        .order("created_at", { ascending: false });

      // hide deleted by default
      const { data, error } = showDeleted ? await q : await q.neq("status", "deleted");

      if (error) console.error(error);
      setRows((data ?? []) as any);
      setLoading(false);
    };

    run();
  }, [router, showDeleted]);

  const approve = async (r: ReqRow) => {
    const dtLocal = finalDT[r.id];
    if (!dtLocal) return alert("Choose FINAL date & time (datetime).");

    try {
      setSavingId(r.id);

      const finalIso = new Date(dtLocal).toISOString();

      const { error: upErr } = await supabase
        .from("post_requests")
        .update({
          status: "approved",
          admin_final_datetime: finalIso,
          needs_action_by: "webmaster",
          updated_at: new Date().toISOString(),
        })
        .eq("id", r.id);

      if (upErr) throw upErr;

      // optional note
      const noteText = (adminNote[r.id] ?? "").trim();
      if (noteText) {
        const { data: auth } = await supabase.auth.getUser();
        const user = auth.user;
        if (user) {
          const { error: nErr } = await supabase.from("notes").insert({
            post_request_id: r.id,
            user_id: user.id,
            role: "admin",
            note_text: noteText,
          });
          if (nErr) throw nErr;
        }
      }

      // notify requester
      const { error: notifErr } = await supabase.from("notifications").insert({
        user_id: r.created_by,
        title: "✅ Request approved",
        message: `Final schedule: ${new Date(finalIso).toLocaleString()}`,
        is_read: false,
      });

      if (notifErr) throw notifErr;

      setRows((prev) =>
        prev.map((x) => (x.id === r.id ? { ...x, status: "approved", admin_final_datetime: finalIso } : x))
      );
      setAdminNote((prev) => ({ ...prev, [r.id]: "" }));
      alert("✅ Approved + notification sent!");
    } catch (e: any) {
      alert(e?.message ?? "Error approving request");
    } finally {
      setSavingId(null);
    }
  };

  const reject = async (r: ReqRow) => {
    try {
      setSavingId(r.id);

      const { error: upErr } = await supabase
        .from("post_requests")
        .update({
          status: "rejected",
          needs_action_by: "webmaster",
          updated_at: new Date().toISOString(),
        })
        .eq("id", r.id);

      if (upErr) throw upErr;

      // optional note
      const noteText = (adminNote[r.id] ?? "").trim();
      if (noteText) {
        const { data: auth } = await supabase.auth.getUser();
        const user = auth.user;
        if (user) {
          const { error: nErr } = await supabase.from("notes").insert({
            post_request_id: r.id,
            user_id: user.id,
            role: "admin",
            note_text: noteText,
          });
          if (nErr) throw nErr;
        }
      }

      const { error: notifErr } = await supabase.from("notifications").insert({
        user_id: r.created_by,
        title: "❌ Request rejected",
        message: noteText ? `Admin note: ${noteText}` : "Your request was rejected.",
        is_read: false,
      });

      if (notifErr) throw notifErr;

      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "rejected" } : x)));
      setAdminNote((prev) => ({ ...prev, [r.id]: "" }));
      alert("✅ Rejected + notification sent!");
    } catch (e: any) {
      alert(e?.message ?? "Error rejecting request");
    } finally {
      setSavingId(null);
    }
  };

  // ✅ Soft Delete
  const softDelete = async (r: ReqRow) => {
    if (!confirm("Delete this request? (soft delete)")) return;

    try {
      setSavingId(r.id);

      const { error } = await supabase
        .from("post_requests")
        .update({
          status: "deleted",
          needs_action_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", r.id);

      if (error) throw error;

      await supabase.from("notifications").insert({
        user_id: r.created_by,
        title: "🗑 Request deleted",
        message: "Your request was deleted by admin.",
        is_read: false,
      });

      // remove from UI if not showing deleted
      if (!showDeleted) setRows((prev) => prev.filter((x) => x.id !== r.id));
      else setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "deleted" } : x)));
    } catch (e: any) {
      alert(e?.message ?? "Error deleting request");
    } finally {
      setSavingId(null);
    }
  };

  // ✅ Restore (only if showDeleted is ON)
  const restore = async (r: ReqRow) => {
    try {
      setSavingId(r.id);

      const { error } = await supabase
        .from("post_requests")
        .update({
          status: "pending",
          needs_action_by: "admin",
          updated_at: new Date().toISOString(),
        })
        .eq("id", r.id);

      if (error) throw error;

      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "pending" } : x)));
    } catch (e: any) {
      alert(e?.message ?? "Error restoring request");
    } finally {
      setSavingId(null);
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
              {/* ✅ logo box */}
              <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
                IEEE
              </div>
              <div>
                <div className="text-xl font-semibold text-slate-900">Admin Panel</div>
                <div className="text-sm text-slate-600">{profile?.email} • approvals</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowDeleted((v) => !v)}
                className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                style={{ borderColor: "rgba(2,6,23,.10)" }}
              >
                {showDeleted ? "Hide deleted" : "Show deleted"}
              </button>

              <button
                onClick={() => router.push("/dashboard")}
                className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                style={{ borderColor: "rgba(2,6,23,.10)" }}
              >
                ← Back
              </button>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border bg-white" style={{ borderColor: "rgba(2,6,23,.10)" }}>
            <table className="min-w-[1200px] w-full text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  <th className="text-left font-semibold p-3">Group</th>
                  <th className="text-left font-semibold p-3">Chapter</th>
                  <th className="text-left font-semibold p-3">Type</th>
                  <th className="text-left font-semibold p-3">Proposed</th>
                  <th className="text-left font-semibold p-3">Status</th>
                  <th className="text-left font-semibold p-3">Final date/time</th>
                  <th className="text-left font-semibold p-3">Admin note</th>
                  <th className="text-left font-semibold p-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td className="p-4 text-slate-500" colSpan={8}>
                      No requests.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => {
                    const st = statusStyle(r.status);
                    const busy = savingId === r.id;

                    return (
                      <tr key={r.id} className="border-t align-top">
                        <td className="p-3">{r.group_name ?? "-"}</td>
                        <td className="p-3">{r.chapter_name ?? "-"}</td>
                        <td className="p-3">{r.post_type ?? "-"}</td>
                        <td className="p-3">{fmt(r.proposed_datetime)}</td>

                        <td className="p-3">
                          <span
                            className="rounded-full px-3 py-1 text-xs font-semibold"
                            style={{ background: st.bg, color: st.text }}
                          >
                            {st.label}
                          </span>
                        </td>

                        <td className="p-3">
                          <input
                            type="datetime-local"
                            value={finalDT[r.id] ?? ""}
                            onChange={(e) => setFinalDT((p) => ({ ...p, [r.id]: e.target.value }))}
                            className="w-[220px] rounded-2xl border bg-white px-3 py-2"
                            style={{ borderColor: "rgba(2,6,23,.10)" }}
                            disabled={st.label === "deleted"}
                          />
                          <div className="mt-2 text-xs text-slate-500">
                            Current: {fmt(r.admin_final_datetime)}
                          </div>
                        </td>

                        <td className="p-3">
                          <textarea
                            value={adminNote[r.id] ?? ""}
                            onChange={(e) => setAdminNote((p) => ({ ...p, [r.id]: e.target.value }))}
                            className="w-[280px] min-h-[86px] rounded-2xl border bg-white px-3 py-2"
                            style={{ borderColor: "rgba(2,6,23,.10)" }}
                            placeholder="Admin note (optional)"
                            disabled={st.label === "deleted"}
                          />
                        </td>

                        <td className="p-3">
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => approve(r)}
                              disabled={busy || st.label === "deleted"}
                              className="rounded-2xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                              style={{
                                background:
                                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                              }}
                            >
                              {busy ? "Saving…" : "Approve"}
                            </button>

                            <button
                              onClick={() => reject(r)}
                              disabled={busy || st.label === "deleted"}
                              className="rounded-2xl border bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              style={{ borderColor: "rgba(2,6,23,.10)" }}
                            >
                              Reject
                            </button>

                            <button
                              onClick={() => router.push(`/requests/${r.id}`)}
                              className="rounded-2xl border bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              style={{ borderColor: "rgba(2,6,23,.10)" }}
                            >
                              Open
                            </button>

                            {/* ✅ Delete / Restore */}
                            {st.label !== "deleted" ? (
                              <button
                                onClick={() => softDelete(r)}
                                disabled={busy}
                                className="rounded-2xl border bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                style={{ borderColor: "rgba(239,68,68,.25)" }}
                              >
                                Delete
                              </button>
                            ) : (
                              <button
                                onClick={() => restore(r)}
                                disabled={busy}
                                className="rounded-2xl border bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                style={{ borderColor: "rgba(2,6,23,.10)" }}
                              >
                                Restore
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <style jsx global>{`
            input:focus,
            textarea:focus {
              border-color: rgba(0, 98, 155, 0.45) !important;
              box-shadow: 0 0 0 4px rgba(0, 181, 226, 0.16) !important;
              outline: none;
            }
          `}</style>
        </div>
      </div>
    </div>
  );
}