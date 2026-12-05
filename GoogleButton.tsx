"use client";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function GoogleButton({ label }: { label: string }) {
  return (
    <button className="btn p" onClick={() => supabaseBrowser().auth.signInWithOAuth({
      provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } })}>
      G&nbsp; {label}
    </button>
  );
}
