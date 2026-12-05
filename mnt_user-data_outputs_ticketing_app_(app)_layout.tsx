import Link from "next/link";
import { NAV, requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";
import { signOut, toggleLang } from "@/app/actions/tickets";

const ICON: Record<string, string> = { "/me":"👤", "/admin/tickets":"🎫", "/admin/scan":"📷",
  "/super/dashboard":"📊", "/super/users":"👥", "/super/logs":"📜", "/super/settings":"⚙️" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { role, name } = await requireRole(["user", "admin", "super_admin"]);
  const { lang, t } = await getL();
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">🎫 {t.app}</div>
        {NAV[role].map((n) => <Link key={n.href} className="nav" href={n.href}>{ICON[n.href]} {n.label[lang]}</Link>)}
        <div className="sp" />
        <div className="mu" style={{ padding: "4px 10px" }}>{name} · {t[role]}</div>
        <form action={toggleLang}><button className="btn">{t.lang}</button></form>
        <form action={signOut}><button className="btn">{t.out}</button></form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
