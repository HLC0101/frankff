"use client";
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

type R = { result: "valid" | "used" | "invalid"; used_at?: string | null; ticket_number?: number; holder_name?: string };

export default function Scanner({ t }: { t: Record<string, string> }) {
  const [res, setRes] = useState<R | null>(null);
  const busy = useRef(false);
  const MSG = { valid: t.ok, used: t.usedMsg, invalid: t.bad };

  useEffect(() => {
    const qr = new Html5Qrcode("reader");
    qr.start({ facingMode: "environment" }, { fps: 10, qrbox: 250 }, async (text) => {
      if (busy.current) return; // يمنع إرسال نفس المسح مرتين
      busy.current = true;
      try {
        const r = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: text }) });
        setRes(await r.json());
      } finally { setTimeout(() => { busy.current = false; }, 2000); }
    }, () => {}).catch(console.error);
    return () => { if (qr.isScanning) qr.stop().catch(() => {}); };
  }, []);

  return (
    <div className="card">
      <div id="reader" style={{ maxWidth: 420 }} />
      {res && res.result && (
        <div className={`res ${res.result}`} role="status">
          {MSG[res.result]}{res.ticket_number ? ` · #${res.ticket_number}` : ""}{res.holder_name ? ` · ${res.holder_name}` : ""}
          {res.result === "used" && res.used_at && <div style={{ fontWeight: 500, fontSize: 14 }}>{t.usedAt}: {new Date(res.used_at).toLocaleString()}</div>}
        </div>
      )}
    </div>
  );
}
