"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { sendTicketEmail } from "@/lib/mail";

const code = (m: string) =>
  m.includes("TICKET_LIMIT_REACHED") ? "LIMIT" : m.includes("FORBIDDEN") ? "FORBIDDEN" : "SERVER";

export async function createTicket(eventId: string, name: string, phone: string, email: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_ticket",
    { p_event_id: eventId, p_name: name, p_phone: phone, p_email: email });
  if (error) return { ok: false as const, code: error.message.includes("INVALID_HOLDER") ? "INVALID" : code(error.message) };
  const sent = await deliver(supabase, data);
  revalidatePath("/admin/tickets");
  return { ok: true as const, sent };
}

async function deliver(supabase: any, tk: any) {
  const { data: ev } = await supabase.from("events").select("name").eq("id", tk.event_id).single();
  const sent = await sendTicketEmail({ to: tk.holder_email, name: tk.holder_name, event: ev?.name ?? "",
    number: tk.ticket_number, token: tk.qr_token }).catch(() => false);
  await supabase.rpc("set_email_status", { p_ticket: tk.id, p_status: sent ? "sent" : "failed" });
  return sent;
}

export async function resendTicketEmail(id: string) {
  const supabase = await createClient();
  const { data: tk } = await supabase.from("tickets").select("*").eq("id", id).single();
  if (!tk) return { ok: false };
  const sent = await deliver(supabase, tk);
  revalidatePath("/admin/tickets");
  return { ok: sent };
}

export async function createEvent(name: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const clean = name.trim().slice(0, 120);
  if (!user || !clean) return { ok: false };
  const { error } = await supabase.from("events").insert({ name: clean, created_by: user.id });
  revalidatePath("/admin/tickets");
  return { ok: !error };
}

export async function deleteTicket(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_ticket", { p_id: id });
  revalidatePath("/admin/tickets");
  return { ok: !error };
}

export async function setRole(userId: string, role: "user" | "admin") {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_role", { p_user: userId, p_role: role });
  revalidatePath("/super/users");
  return { ok: !error };
}

export async function setLimit(limit: number | null) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_ticket_limit", { p_limit: limit });
  revalidatePath("/super/settings");
  return { ok: !error };
}

export async function toggleLang() {
  const store = await cookies();
  store.set("lang", store.get("lang")?.value === "ar" ? "en" : "ar", { path: "/", maxAge: 31536000 });
  revalidatePath("/", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
