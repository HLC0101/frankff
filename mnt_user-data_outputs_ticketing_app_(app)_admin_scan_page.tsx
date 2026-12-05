import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";
import Scanner from "@/components/Scanner";

export default async function Page() {
  await requireRole(["admin", "super_admin"]);
  const { t } = await getL();
  return (<><div className="top"><h1>{t.scan}</h1></div><Scanner t={t} /></>);
}
