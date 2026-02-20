"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

const GROUPS = ["IEEE SB", "Chapters"];
const CHAPTERS = [
  "ComSoc",
  "WIE",
  "RAS",
  "SIGHT",
  "CAS",
  "CS",
  "CIS",
  "IES",
  "IAS",
  "PES",
  "AESS",
  "SMC",
];
const POST_TYPES = ["Reel", "Post"];

const BRAND = {
  ieeeBlue: "#00629B",
  cyan: "#00B5E2",
  softBg: "#F6F8FB",
};

export default function NewRequestPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [groupName, setGroupName] = useState("IEEE SB");
  const [chapterName, setChapterName] = useState("ComSoc");
  const [postType, setPostType] = useState("Reel");
  const [description, setDescription] = useState("");
  const [proposedDT, setProposedDT] = useState(""); // datetime-local
  const [webmasterNote, setWebmasterNote] = useState("");

  useEffect(() => {
    const guard = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace("/login");
        return;
      }
      setLoading(false);
    };
    guard();
  }, [router]);

  const submit = async () => {
    setMsg(null);

    if (!description.trim())
      return setMsg({ type: "err", text: "❌ Description is required." });
    if (!proposedDT)
      return setMsg({
        type: "err",
        text: "❌ Proposed date & time is required.",
      });

    try {
      setSaving(true);

      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) {
        router.replace("/login");
        return;
      }

      // 1) Create request
      const { data: inserted, error: insErr } = await supabase
        .from("post_requests")
        .insert({
          created_by: user.id,
          group_name: groupName,
          chapter_name: chapterName,
          post_type: postType,
          description: description.trim(),
          proposed_datetime: new Date(proposedDT).toISOString(),
          status: "pending",
          needs_action_by: "admin",
        })
        .select("id")
        .single();

      if (insErr) throw insErr;

      // 2) Add webmaster note (optional)
      if (webmasterNote.trim()) {
        const { error: noteErr } = await supabase.from("notes").insert({
          post_request_id: inserted.id,
          user_id: user.id,
          role: "webmaster",
          note_text: webmasterNote.trim(),
        });
        if (noteErr) throw noteErr;
      }

      // 3) Activity log
      await supabase.from("activity_log").insert({
        user_id: user.id,
        action_type: "create_request",
        points: 3,
      });

      // 4) Update profile activity (optional)
      await supabase
        .from("profiles")
        .update({ last_action_at: new Date().toISOString() })
        .eq("id", user.id);

      setMsg({ type: "ok", text: "✅ Request submitted!" });
      router.push("/requests");
    } catch (e: any) {
      setMsg({
        type: "err",
        text: `❌ ${e?.message ?? "Something went wrong."}`,
      });
    } finally {
      setSaving(false);
    }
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
        <div className="w-full max-w-lg rounded-3xl border bg-white/80 p-7 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          <div className="flex items-center gap-3">
            {/* logo */}
            <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
              IEEE
            </div>
            <div className="flex-1">
              <div className="h-3 w-44 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-72 rounded bg-slate-200" />
            </div>
          </div>
          <div className="mt-6 h-44 w-full rounded-2xl bg-slate-200" />
          <div className="mt-6 text-center text-xs text-slate-500">
            Loading form…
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
      <div className="mx-auto w-full max-w-3xl py-8">
        {/* badge */}
        <div className="mb-5 flex items-center justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-white/70 px-4 py-2 shadow-sm">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
              }}
            />
            <span className="text-xs font-semibold text-slate-700">
              IEEE • New Request • Scheduling
            </span>
          </div>
        </div>

        <div className="rounded-3xl border bg-white/80 p-6 shadow-[0_8px_30px_rgba(2,6,23,.08)] backdrop-blur">
          {/* header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              {/* ✅ requested logo design */}
              <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
                IEEE
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  New Post Request
                </h1>
                <p className="text-sm text-slate-600">
                  Scheduling • date + heure
                </p>
              </div>
            </div>

            <button
              onClick={() => router.push("/dashboard")}
              className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Back
            </button>
          </div>

          {/* form card */}
          <div className="mt-6 rounded-2xl border bg-white p-6"
            style={{ borderColor: "rgba(2,6,23,.10)" }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Group">
                <select
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Chapter">
                <select
                  value={chapterName}
                  onChange={(e) => setChapterName(e.target.value)}
                  className="mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                >
                  {CHAPTERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Post type">
                <select
                  value={postType}
                  onChange={(e) => setPostType(e.target.value)}
                  className="mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                >
                  {POST_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Proposed date & time">
                <input
                  type="datetime-local"
                  value={proposedDT}
                  onChange={(e) => setProposedDT(e.target.value)}
                  className="mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                />
              </Field>
            </div>

            <div className="mt-5">
              <Field label="What will you post?" hint="Be specific (caption, CTA, assets)">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Example: Team building activity REEL + short caption + CTA..."
                  className="mt-2 w-full min-h-[120px] rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                />
              </Field>
            </div>

            <div className="mt-4">
              <Field label="Webmaster notes" hint="Optional (links, drive assets, references)">
                <textarea
                  value={webmasterNote}
                  onChange={(e) => setWebmasterNote(e.target.value)}
                  placeholder="Links, assets, extra info..."
                  className="mt-2 w-full min-h-[96px] rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-4"
                  style={{ borderColor: "rgba(2,6,23,.10)" }}
                />
              </Field>
            </div>

            <button
              onClick={submit}
              disabled={saving}
              className="mt-5 w-full rounded-2xl py-3 text-sm font-semibold text-white transition disabled:opacity-50"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,98,155,1), rgba(0,181,226,1))",
                boxShadow: "0 14px 28px rgba(0,98,155,.18)",
              }}
            >
              {saving ? "Submitting…" : "Submit Request"}
            </button>

            {msg && (
              <div
                className="mt-4 rounded-2xl border px-4 py-3 text-sm"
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
          </div>

          <div className="mt-6 text-center text-xs text-slate-500">
            Secured by Supabase 
          </div>
        </div>
      </div>

      <style jsx global>{`
        input:focus,
        textarea:focus,
        select:focus {
          border-color: rgba(0, 98, 155, 0.45) !important;
          box-shadow: 0 0 0 4px rgba(0, 181, 226, 0.16) !important;
        }
      `}</style>
    </div>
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
      <div className="flex items-end justify-between gap-3">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
      </div>
      {children}
    </div>
  );
}