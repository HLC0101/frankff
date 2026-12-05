import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const { token } = await req.json();
  if (typeof token !== "string" || token.length < 16 || token.length > 128)
    return NextResponse.json({ result: "invalid" });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("scan_ticket", { p_token: token });
  if (error) {
    const forbidden = error.message.includes("FORBIDDEN");
    return NextResponse.json({ error: forbidden ? "FORBIDDEN" : "SERVER" }, { status: forbidden ? 403 : 500 });
  }
  return NextResponse.json(data); // { result: 'valid'|'used'|'invalid', ticket_number, used_at }
}
