import { NextResponse } from "next/server";

export async function GET(request: Request) {
  // Supabase uses the URL hash for session; browser will store it.
  // We just redirect to dashboard after callback.
  const url = new URL(request.url);
  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
