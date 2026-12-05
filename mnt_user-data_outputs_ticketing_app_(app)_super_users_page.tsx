import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";
import UsersClient from "@/components/UsersClient";

export default async function Page() {
  const { supabase } = await requireRole(["super_admin"]);
  const { t } = await getL();
  const { data } = await supabase.from("profiles").select("id,full_name,email,role").order("created_at");
  return (<><div className="top"><h1>{t.users}</h1></div><UsersClient users={data ?? []} t={t} /></>);
}
