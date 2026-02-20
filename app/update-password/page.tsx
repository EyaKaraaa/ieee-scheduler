"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function UpdatePassword() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const update = async () => {
    const { error } = await supabase.auth.updateUser({ password });

    if (error) return setMsg("❌ " + error.message);

    setMsg("✅ Password updated");
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white p-8 rounded-2xl border w-full max-w-md">
<div className="h-11 w-11 rounded-2xl bg-[#00629B] text-white flex items-center justify-center font-bold">
            IEEE
          </div>
        <h2 className="text-xl font-semibold mb-4">New password</h2>

        <input
          type="password"
          placeholder="New password"
          className="w-full border rounded-xl px-4 py-3 mb-4"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={update}
          className="w-full bg-[#00629B] text-white py-3 rounded-xl"
        >
          Update password
        </button>

        {msg && <div className="mt-4">{msg}</div>}
      </div>
    </div>
  );
}