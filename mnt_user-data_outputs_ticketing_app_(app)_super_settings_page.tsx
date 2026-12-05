import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";
import LimitForm from "@/components/LimitForm";

export default async function Page() {
  const { supabase } = await requireRole(["super_admin"]);
  const { t } = await getL();
  const { data } = await supabase.rpc("get_ticket_limit");
  return (<><div className="top"><h1>{t.settings}</h1></div><LimitForm initial={data ?? null} t={t} /></>);
}
