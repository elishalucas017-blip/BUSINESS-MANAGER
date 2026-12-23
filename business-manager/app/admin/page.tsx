"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type Profile = { id: string; email: string; system_role: string; created_at: string };
type Business = { id: string; name: string; owner_id: string | null; plan: string; currency?: string };
type Payment = { id: string; business_id: string; amount: number; status: string; payment_method?: string; phone_number?: string; transaction_ref?: string };

export default function SuperAdminPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminId, setAdminId] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const verify = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push("/login"); return; }
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
      if (!profile || profile.system_role !== "super_admin") { router.push("/"); return; }
      setAdminEmail(session.user.email || "");
      setAdminId(session.user.id);
      setAuthorized(true);
      await loadData();
      setLoading(false);
    };
    verify();
  }, [router]);

  const loadData = async () => {
    const [p, b, pay] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("businesses").select("*").order("created_at", { ascending: false }),
      supabase.from("subscription_payments").select("*").order("created_at", { ascending: false }),
    ]);
    if (p.data) setProfiles(p.data as Profile[]);
    if (b.data) setBusinesses(b.data as Business[]);
    if (pay.data) setPayments(pay.data as Payment[]);
  };

  const togglePlan = async (biz: Business) => {
    const newPlan = biz.plan === "PREMIUM" ? "FREE" : "PREMIUM";
    setUpdatingId(biz.id);
    const { error } = await supabase.from("businesses").update({ plan: newPlan }).eq("id", biz.id);
    if (!error) {
      await supabase.from("audit_logs").insert([{ actor_id: adminId, action: `Changed ${biz.name} to ${newPlan}`, target_table: "businesses", target_id: biz.id }]);
      await loadData();
    }
    setUpdatingId(null);
  };

  const approvePayment = async (pay: Payment) => {
    setUpdatingId(pay.id);
    const { error } = await supabase.from("subscription_payments").update({ status: "completed" }).eq("id", pay.id);
    if (!error && pay.business_id) {
      await supabase.from("businesses").update({ plan: "PREMIUM" }).eq("id", pay.business_id);
      await supabase.from("audit_logs").insert([{ actor_id: adminId, action: `Approved TZS ${pay.amount} (Ref: ${pay.transaction_ref || "-"})`, target_table: "subscription_payments", target_id: pay.id }]);
      await loadData();
    }
    setUpdatingId(null);
  };

  if (loading || !authorized) return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">Inakagua Super Admin...</div>;

  const freeCount = businesses.filter((b) => (b.plan || "FREE") === "FREE").length;
  const premiumCount = businesses.filter((b) => b.plan === "PREMIUM").length;
  const totalRevenue = payments.filter((p) => p.status === "completed" || p.status === "paid").reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <span className="text-xs font-bold uppercase text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full">SUPER ADMIN</span>
            <h1 className="text-2xl font-extrabold text-white mt-2">BUSINESS MANAGER — Global Overview</h1>
            <p className="text-xs text-slate-400">{adminEmail}</p>
          </div>
          <button onClick={() => router.push("/")} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer">← Dashibodi Yangu</button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5"><p className="text-xs text-slate-400">Total Users</p><p className="text-2xl font-bold mt-1">{profiles.length}</p></div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5"><p className="text-xs text-slate-400">Businesses</p><p className="text-2xl font-bold text-blue-400 mt-1">{businesses.length}</p></div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5"><p className="text-xs text-slate-400">FREE</p><p className="text-2xl font-bold mt-1">{freeCount}</p></div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5"><p className="text-xs text-slate-400">PREMIUM</p><p className="text-2xl font-bold text-amber-400 mt-1">{premiumCount}</p></div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5"><p className="text-xs text-slate-400">Total Revenue</p><p className="text-2xl font-bold text-emerald-400 mt-1">TZS {totalRevenue.toLocaleString()}</p></div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800"><h2 className="font-bold text-sm">Malipo ya Wateja ({payments.length})</h2></div>
          <div className="divide-y divide-slate-800">
            {payments.length === 0 ? <p className="p-6 text-sm text-slate-400">Hakuna malipo yaliyotumwa bado.</p> : payments.map((pay) => {
              const biz = businesses.find((b) => b.id === pay.business_id);
              const done = pay.status === "completed" || pay.status === "paid";
              return (
                <div key={pay.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm">{biz ? biz.name : "Biashara"} — TZS {Number(pay.amount).toLocaleString()}</p>
                    <p className="text-xs text-slate-400">Njia: {pay.payment_method || "-"} • Simu: {pay.phone_number || "-"} • Ref: <span className="text-amber-300 font-bold">{pay.transaction_ref || "-"}</span></p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-amber-300">{done ? "IMETHIBITISHWA" : "INASUBIRI"}</span>
                    {!done && <button onClick={() => approvePayment(pay)} disabled={updatingId === pay.id} className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer">Thibitisha & Pandisha PREMIUM</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800"><h2 className="font-bold text-sm">Biashara Zote ({businesses.length})</h2></div>
          <div className="divide-y divide-slate-800">
            {businesses.map((biz) => {
              const owner = profiles.find((p) => p.id === biz.owner_id);
              const isPrem = biz.plan === "PREMIUM";
              return (
                <div key={biz.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm">{biz.name}</p>
                    <p className="text-xs text-slate-400">{owner ? owner.email : "Haijaunganishwa"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-amber-300">{biz.plan || "FREE"}</span>
                    <button onClick={() => togglePlan(biz)} disabled={updatingId === biz.id} className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer">{isPrem ? "Shusha FREE" : "Pandisha PREMIUM"}</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800"><h2 className="font-bold text-sm">Watumiaji Wote ({profiles.length})</h2></div>
          <div className="divide-y divide-slate-800">
            {profiles.map((u) => (
              <div key={u.id} className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span>{u.email}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-800 text-amber-300">{u.system_role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
