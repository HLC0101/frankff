import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";

export default async function Page() {
  const { supabase } = await requireRole(["super_admin"]);
  const { lang, t } = await getL();
  const { data } = await supabase.rpc("dashboard_stats");
  const board: { id: string; full_name: string; tickets: number }[] = data?.leaderboard ?? [];
  const max = board[0]?.tickets || 1;
  return (
    <>
      <div className="top"><h1>{t.dash}</h1></div>
      <div className="card"><div className="mu">{t.total}</div>
        <div className="big">{Number(data?.total ?? 0).toLocaleString(lang === "ar" ? "ar" : "en")}</div></div>
      <div className="card sc"><table>
        <thead><tr><th>{t.rank}</th><th>{t.who}</th><th style={{ width: "40%" }} /><th>{t.count}</th></tr></thead>
        <tbody>{board.map((r, i) => (
          <tr key={r.id}><td>{i + 1}</td><td>{r.full_name}</td>
            <td><div className="bar" style={{ width: `${(r.tickets / max) * 100}%` }} /></td><td>{r.tickets}</td></tr>))}</tbody>
      </table></div>
    </>
  );
}
