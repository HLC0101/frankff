import GoogleButton from "@/components/GoogleButton";
import { getL } from "@/lib/i18n";
import { toggleLang } from "@/app/actions/tickets";

export default async function Login() {
  const { t } = await getL();
  return (
    <div className="login">
      <div className="brand">🎫 {t.app}</div>
      <h1>{t.title}</h1>
      <p><GoogleButton label={t.google} /></p>
      <form action={toggleLang}><button className="btn">{t.lang}</button></form>
    </div>
  );
}
