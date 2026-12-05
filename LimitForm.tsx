"use client";
import { useState, useTransition } from "react";
import { setLimit } from "@/app/actions/tickets";

export default function LimitForm({ initial, t }: { initial: number | null; t: Record<string, string> }) {
  const [v, setV] = useState(initial?.toString() ?? "");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="card row">
      <label>{t.limit} <input type="number" min={1} value={v} onChange={(e) => setV(e.target.value)} placeholder={t.noLimit} /></label>
      <button className="btn p" disabled={pending} onClick={() => start(async () => {
        const n = parseInt(v); const r = await setLimit(Number.isFinite(n) && n > 0 ? n : null);
        setMsg(r.ok ? t.saved : t.err); })}>{t.save}</button>
      {msg && <span role="status">{msg}</span>}
    </div>
  );
}
