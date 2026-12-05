"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setRole } from "@/app/actions/tickets";

export default function UsersClient({ users, t }: { users: any[]; t: Record<string, string> }) {
  const [q, setQ] = useState("");
  const [, start] = useTransition();
  const router = useRouter();
  const f = users.filter((u) => `${u.full_name ?? ""} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="card"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} size={28} /></div>
      <div className="card sc"><table>
        <thead><tr><th>{t.name}</th><th>{t.email}</th><th>{t.role}</th></tr></thead>
        <tbody>{f.map((u) => (
          <tr key={u.id}><td>{u.full_name ?? "—"}</td><td>{u.email}</td>
            <td>{u.role === "super_admin"
              ? <span className="tag super_admin">{t.super_admin} · {t.locked}</span>
              : <select value={u.role} onChange={(e) => start(async () => { await setRole(u.id, e.target.value as any); router.refresh(); })}>
                  <option value="user">{t.user}</option><option value="admin">{t.admin}</option></select>}</td></tr>))}</tbody>
      </table></div>
    </>
  );
}
