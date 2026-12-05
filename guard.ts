// حماية الصفحات في الخادم. الحماية الحقيقية في قاعدة البيانات؛ هذه طبقة إضافية.
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export type Role = "user" | "admin" | "super_admin";

export async function requireRole(allowed: Role[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles").select("role, full_name").eq("id", user.id).single();
  if (!profile || !allowed.includes(profile.role as Role)) notFound(); // 404: لا نكشف وجود الصفحة
  return { supabase, user, role: profile.role as Role, name: (profile.full_name as string | null) ?? user.email ?? "" };
}

// عناصر القائمة الجانبية حسب الدور
export const NAV: Record<Role, { href: string; label: { ar: string; en: string } }[]> = {
  user: [{ href: "/me", label: { ar: "صفحتي", en: "My page" } }],
  admin: [
    { href: "/me", label: { ar: "صفحتي", en: "My page" } },
    { href: "/admin/tickets", label: { ar: "التذاكر", en: "Tickets" } },
    { href: "/admin/scan", label: { ar: "ماسح QR", en: "QR Scanner" } },
  ],
  super_admin: [
    { href: "/me", label: { ar: "صفحتي", en: "My page" } },
    { href: "/admin/tickets", label: { ar: "التذاكر", en: "Tickets" } },
    { href: "/admin/scan", label: { ar: "ماسح QR", en: "QR Scanner" } },
    { href: "/super/dashboard", label: { ar: "لوحة التحكم", en: "Dashboard" } },
    { href: "/super/users", label: { ar: "المستخدمون", en: "Users" } },
    { href: "/super/logs", label: { ar: "السجلات", en: "Logs" } },
    { href: "/super/settings", label: { ar: "الإعدادات", en: "Settings" } },
  ],
};
