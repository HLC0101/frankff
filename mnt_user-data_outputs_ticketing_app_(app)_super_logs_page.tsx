import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";

export default async function Page() {
  const { supabase } = await requireRole(["super_admin"]);
  const { lang, t } = await getL();
  const { data } = await supabase.from("logs")
    .select("id,action,created_at,actor:profiles(full_name)").order("id", { ascending: false }).limit(300);
  return (
    <>
      <div className="top"><h1>{t.logs}</h1></div>
      <div className="card sc"><table>
        <thead><tr><th>{t.time}</th><th>{t.by2}</th><th>{t.act}</th></tr></thead>
        <tbody>{(data ?? []).map((l: any) => (
          <tr key={l.id}>
            <td>{new Date(l.created_at).toLocaleString(lang === "ar" ? "ar" : "en-GB")}</td>
            <td>{l.actor?.full_name ?? "—"}</td><td>{t[l.action] ?? l.action}</td></tr>))}</tbody>
      </table></div>
    </>
  );
}
