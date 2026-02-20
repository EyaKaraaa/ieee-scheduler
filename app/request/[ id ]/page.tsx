"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureProfile, Profile } from "@/lib/ensureProfile";

type ReqRow = {
  id: string;
  created_by: string;
  group_name: string | null;
  chapter_name: string | null;
  post_type: string | null;
  description: string | null;
  proposed_datetime: string | null;
  admin_final_datetime: string | null;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type NoteRow = {
  id: string;
  post_request_id: string;
  user_id: string;
  role: string | null; // admin/webmaster
  note_text: string | null;
  created_at: string;
};

function fmt(dt?: string | null) {
  if (!dt) return "-";
  return new Date(dt).toLocaleString();
}

export default function RequestDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [req, setReq] = useState<ReqRow | null>(null);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [newNote, setNewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setMsg(null);
    setLoading(true);

    const prof = await ensureProfile();
    if (!prof) return router.replace("/login");
    setProfile(prof);

    if (!id) {
      setMsg("❌ Missing request id");
      setLoading(false);
      return;
    }

    const { data: r, error: rErr } = await supabase
      .from("post_requests")
      .select(
        "id,created_by,group_name,chapter_name,post_type,description,proposed_datetime,admin_final_datetime,status,created_at,updated_at"
      )
      .eq("id", id)
      .single();

    if (rErr) {
      setMsg(`❌ ${rErr.message}`);
      setLoading(false);
      return;
    }

    const { data: n, error: nErr } = await supabase
      .from("notes")
      .select("id,post_request_id,user_id,role,note_text,created_at")
      .eq("post_request_id", id)
      .order("created_at", { ascending: true });

    if (nErr) setMsg(`❌ ${nErr.message}`);

    setReq(r as any);
    setNotes((n ?? []) as any);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addNote = async () => {
    setMsg(null);
    const text = newNote.trim();
    if (!text) return;

    try {
      setSaving(true);

      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) return router.replace("/login");

      const role = profile?.role === "admin" ? "admin" : "webmaster";

      const { error } = await supabase.from("notes").insert({
        post_request_id: id,
        user_id: user.id,
        role,
        note_text: text,
      });

      if (error) throw error;

      setNewNote("");
      await load();
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Error adding note"}`);
    } finally {
      setSaving(false);
    }
  };

  const badgeClass = (s?: string | null) => {
    if (s === "approved") return "bg-green-100 text-green-700";
    if (s === "pending") return "bg-yellow-100 text-yellow-700";
    if (s === "rejected") return "bg-red-100 text-red-700";
    return "bg-slate-100 text-slate-700";
  };

  if (loading) return <div className="p-8 text-slate-600">Loading...</div>;

  if (!req) {
    return (
      <div className="p-8">
        <div className="text-slate-700">{msg ?? "Not found"}</div>
        <button
          onClick={() => router.push("/requests")}
          className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
              IEEE
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-900">Request Details</div>
              <div className="text-sm text-slate-500">#{req.id.slice(0, 8)}</div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => router.push("/requests")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
            >
              Requests
            </button>
            {profile?.role === "admin" && (
              <button
                onClick={() => router.push("/admin")}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
              >
                Admin
              </button>
            )}
          </div>
        </div>

        {msg && <div className="mt-4 text-sm text-red-600">{msg}</div>}

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-semibold text-slate-900">
              {(req.group_name ?? "—") + " • " + (req.chapter_name ?? "—") + " • " + (req.post_type ?? "—")}
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeClass(req.status)}`}>
              {req.status ?? "—"}
            </span>
          </div>

          <div className="mt-3 text-sm text-slate-700 whitespace-pre-wrap">
            {req.description ?? ""}
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Proposed date/time</div>
              <div className="mt-1 font-semibold">{fmt(req.proposed_datetime)}</div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Final date/time</div>
              <div className="mt-1 font-semibold">{fmt(req.admin_final_datetime)}</div>
            </div>
          </div>

          <div className="mt-4 text-xs text-slate-500">
            Created: {fmt(req.created_at)} • Updated: {fmt(req.updated_at)}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold text-slate-900">Notes</div>
            <div className="text-sm text-slate-500">
              {notes.length} message{notes.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {notes.length === 0 && (
              <div className="text-sm text-slate-600">No notes yet.</div>
            )}

            {notes.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 ${
                  n.role === "admin"
                    ? "border-blue-200 bg-blue-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-700">
                    {n.role === "admin" ? "Admin" : "Webmaster"}
                  </div>
                  <div className="text-xs text-slate-500">{fmt(n.created_at)}</div>
                </div>
                <div className="mt-2 text-sm text-slate-800 whitespace-pre-wrap">
                  {n.note_text ?? ""}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <label className="text-sm font-medium text-slate-700">
              Add a note ({profile?.role === "admin" ? "Admin" : "Webmaster"})
            </label>
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="mt-2 w-full min-h-[90px] rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-[#00B5E2] focus:border-transparent"
              placeholder="Write a note..."
            />
            <button
              onClick={addNote}
              disabled={saving || !newNote.trim()}
              className="mt-3 rounded-xl bg-[#00629B] text-white px-5 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : "Send note"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
