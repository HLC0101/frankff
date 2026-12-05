"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { createEvent, createTicket, deleteTicket, resendTicketEmail } from "@/app/actions/tickets";

export default function TicketsClient({ events, tickets, isSuper, t, lang }:
  { events: any[]; tickets: any[]; isSuper: boolean; t: Record<string, string>; lang: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [ev, setEv] = useState(events[0]?.id ?? "");
  const [evName, setEvName] = useState("");
  const [f, setF] = useState({ name: "", phone: "", email: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [shown, setShown] = useState<{ t: any; img: string } | null>(null);

  const show = async (k: any) => setShown({ t: k, img: await QRCode.toDataURL(k.qr_token, { margin: 1, width: 300 }) });
  const fmt = (d: string) => new Date(d).toLocaleString(lang === "ar" ? "ar" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ev) return setMsg({ ok: false, text: t.noEvents });
    start(async () => {
      const r = await createTicket(ev, f.name, f.phone, f.email);
      if (r.ok) { setMsg({ ok: r.sent, text: r.sent ? t.okSent : t.okNoMail }); setF({ name: "", phone: "", email: "" }); }
      else setMsg({ ok: false, text: r.code === "LIMIT" ? t.lim : r.code === "INVALID" ? t.invalid : t.err });
      router.refresh();
    });
  };

  return (
    <>
      <form className="card row" onSubmit={create}>
        <select value={ev} onChange={(e) => setEv(e.target.value)} aria-label={t.event}>
          {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <input required minLength={2} maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t.holder} />
        <input required type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder={t.phone} dir="ltr" />
        <input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder={t.mail} dir="ltr" />
        <button className="btn p" disabled={pending}>{t.create}</button>
        {msg && <span className={msg.ok ? "" : "msg"} role="status">{msg.text}</span>}
      </form>
      <div className="card row">
        <input value={evName} onChange={(e) => setEvName(e.target.value)} placeholder={t.newEvent} />
        <button className="btn" onClick={() => start(async () => { await createEvent(evName); setEvName(""); router.refresh(); })}>{t.addEvent}</button>
      </div>
      {shown && (
        <div className="stub">
          <div className="qr"><img src={shown.img} alt="QR" /></div>
          <div><b>#{shown.t.ticket_number} · {shown.t.holder_name}</b><div className="mu">{shown.t.holder_email}</div>
            <span className={`tag ${shown.t.status}`}>{t[shown.t.status]}</span></div>
        </div>
      )}
      <div className="card sc"><table>
        <thead><tr><th>{t.no}</th><th>{t.holder}</th><th>{t.phone}</th><th>{t.mail}</th><th>{t.emailSt}</th><th>{t.by}</th><th>{t.at}</th><th>{t.st}</th><th /></tr></thead>
        <tbody>{tickets.map((k) => (
          <tr key={k.id}>
            <td>#{k.ticket_number}</td><td>{k.holder_name}</td><td dir="ltr">{k.holder_phone}</td><td dir="ltr">{k.holder_email}</td>
            <td>{t[k.email_status]}</td><td>{k.creator?.full_name ?? "—"}</td><td>{fmt(k.created_at)}</td>
            <td><span className={`tag ${k.status}`}>{t[k.status]}</span></td>
            <td><button className="btn" onClick={() => show(k)}>{t.showQr}</button>{" "}
              <button className="btn" disabled={pending} onClick={() => start(async () => { await resendTicketEmail(k.id); router.refresh(); })}>{t.resend}</button>{" "}
              {isSuper && <button className="btn d" onClick={() => start(async () => { await deleteTicket(k.id); router.refresh(); })}>{t.del}</button>}</td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}
