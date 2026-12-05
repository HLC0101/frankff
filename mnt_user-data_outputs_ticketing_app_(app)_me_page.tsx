import { requireRole } from "@/lib/guard";
import { getL } from "@/lib/i18n";

export default async function Me() {
  const { role, name, user } = await requireRole(["user", "admin", "super_admin"]);
  const { t } = await getL();
  return (
    <>
      <div className="top"><h1>{t.me}</h1></div>
      <div className="card">
        <b>{t.hello}, {name}</b>
        <div className="mu">{user.email}</div>
        <span className={`tag ${role}`}>{t[role]}</span>
        {role === "user" && <p>{t.noperm}</p>}
      </div>
    </>
  );
}
