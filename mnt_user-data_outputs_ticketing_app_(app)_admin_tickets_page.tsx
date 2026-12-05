import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";
import TicketsClient from "@/components/TicketsClient";

export default async function Page() {
  const { supabase, role } = await requireRole(["admin", "super_admin"]);
  const { lang, t } = await getL();
  const [{ data: events }, { data: tickets }] = await Promise.all([
    supabase.from("events").select("id,name").order("created_at"),
    supabase.from("tickets")
      .select("id,ticket_number,qr_token,status,created_at,event_id,holder_name,holder_phone,holder_email,email_status,creator:profiles!tickets_created_by_fkey(full_name)")
      .order("ticket_number", { ascending: false }).limit(500),
  ]);
  return (
    <>
      <div className="top"><h1>{t.tickets}</h1></div>
      <TicketsClient events={events ?? []} tickets={(tickets ?? []) as any} isSuper={role === "super_admin"} t={t} lang={lang} />
    </>
  );
}
