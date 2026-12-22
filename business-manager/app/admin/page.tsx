"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type Profile = {
  id: string;
  email: string;
  system_role: string;
  created_at: string;
};

type Business = {
  id: string;
  name: string;
  owner_id: string | null;
  plan: string;
  currency?: string;
  created_at: string;
};

type Payment = {
  id: string;
  business_id: string;
  amount: number;
  status: string;
  created_at: string;
};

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
    const verifySuperAdmin = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error || !profile || profile.system_role !== "super_admin") {
        router.push("/");
        return;
      }

      setAdminEmail(session.user.email || "");
      setAdminId(session.user.id);
      setAuthorized(true);
      await loadAdminData();
      setLoading(false);
    };

    verifySuperAdmin();
  }, [router]);

  const loadAdminData = async () => {
    const [profilesRes, businessesRes, paymentsRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("businesses").select("*").order("created_at", { ascending: false }),
      supabase.from("subscription_payments").select("*").order("created_at", { ascending: false }),
    ]);

    if (profilesRes.data) setProfiles(profilesRes.data as Profile[]);
    if (businessesRes.data) setBusinesses(businessesRes.data as Business[]);
    if (paymentsRes.data) setPayments(paymentsRes.data as Payment[]);
  };

  const handleTogglePlan = async (business: Business) => {
    const newPlan = business.plan === "PREMIUM" ? "FREE" : "PREMIUM";
    setUpdatingId(business.id);

    const { error } = await supabase
      .from("businesses")
      .update({ plan: newPlan })
      .eq("id", business.id);

    if (!error) {
      await supabase.from("audit_logs").insert([
        {
          actor_id: adminId,
          action: `Changed business "${business.name}" plan to ${newPlan}`,
          target_table: "businesses",
          target_id: business.id,
        },
      ]);
      await loadAdminData();
    } else {
      alert("Error: " + error.message);
    }

    setUpdatingId(null);
  };

  if (loading || !authorized) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Inakagua mamlaka ya Super Admin...
      </div>
    );
  }

  const freeCount = businesses.filter((b) => (b.plan || "FREE") === "FREE").length;
  const premiumCount = businesses.filter((b) => b.plan === "PREMIUM").length;
  const totalRevenue = payments
    .filter((p) => p.status === "completed" || p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <span className="text-xs font-bold uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-full">
              SUPER ADMIN CONTROL PANEL
            </span>
            <h1 className="text-2xl font-extrabold text-white mt-2">
              BUSINESS MANAGER — Global Overview
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Umeingia kama: {adminEmail}</p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
          >
            ← Rudi Kwenye Dashibodi Yangu
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs text-slate-400">Total Users</p>
            <p className="text-2xl font-bold text-white mt-1">{profiles.length}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs text-slate-400">Total Businesses</p>
            <p className="text-2xl font-bold text-blue-400 mt-1">{businesses.length}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs text-slate-400">FREE Accounts</p>
            <p className="text-2xl font-bold text-slate-200 mt-1">{freeCount}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs text-slate-400">PREMIUM Accounts</p>
            <p className="text-2xl font-bold text-amber-400 mt-1">{premiumCount}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs text-slate-400">Total Revenue</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              TZS {totalRevenue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="font-bold text-white text-sm">
              Biashara Zote na Vifurushi ({businesses.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-800">
            {businesses.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">Hakuna biashara bado.</p>
            ) : (
              businesses.map((biz) => {
                const owner = profiles.find((p) => p.id === biz.owner_id);
                const isPremium = biz.plan === "PREMIUM";

                return (
                  <div
                    key={biz.id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-semibold text-white text-sm">{biz.name}</p>
                      <p className="text-xs text-slate-400">
                        Mmiliki: {owner ? owner.email : "Haijaunganishwa"} • {biz.currency || "TZS"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          isPremium
                            ? "bg-amber-400/15 text-amber-400 border border-amber-400/30"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {biz.plan || "FREE"}
                      </span>

                      <button
                        onClick={() => handleTogglePlan(biz)}
                        disabled={updatingId === biz.id}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                          isPremium
                            ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                            : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                        }`}
                      >
                        {updatingId === biz.id
                          ? "..."
                          : isPremium
                          ? "Shusha kwenda FREE"
                          : "Pandisha kwenda PREMIUM"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="font-bold text-white text-sm">
              Watumiaji Wote Waliojisajili ({profiles.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-800">
            {profiles.map((user) => (
              <div
                key={user.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium text-white">{user.email}</p>
                  <p className="text-xs text-slate-400">
                    Alijiunga: {new Date(user.created_at).toLocaleDateString("sw-TZ")}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-amber-300">
                  {user.system_role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}