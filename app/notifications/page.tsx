"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Notification = {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const [rows, setRows] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;

      if (!user) return;

      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setRows((data ?? []) as Notification[]);
      setLoading(false);
    };

    load();
  }, []);

  const markRead = async (id: string) => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    setRows((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold mb-4">Notifications</h1>

      {rows.length === 0 && (
        <div className="text-slate-500">No notifications yet.</div>
      )}

      <div className="space-y-3">
        {rows.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-xl border bg-white ${
              !n.is_read ? "border-blue-400" : "border-slate-200"
            }`}
          >
            <div className="font-semibold">{n.title}</div>

            <div className="text-sm text-slate-600 mt-1">
              {n.message}
            </div>

            <div className="text-xs text-slate-400 mt-2">
              {new Date(n.created_at).toLocaleString()}
            </div>

            {!n.is_read && (
              <button
                onClick={() => markRead(n.id)}
                className="mt-2 text-xs text-blue-600 font-semibold"
              >
                Mark as read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
