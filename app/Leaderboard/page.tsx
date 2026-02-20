"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function LeaderboardPage() {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("activity_log")
        .select("user_id, points")
        .order("points", { ascending: false });

      setRows(data ?? []);
    };

    load();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">🏆 Leaderboard</h1>

      <div className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="border p-3 rounded">
            #{i + 1} — {r.user_id} — {r.points} pts
          </div>
        ))}
      </div>
    </div>
  );
}
