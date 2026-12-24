"use client";
import { useState } from "react";

type Props = {
  userId: string;
  plan: string;
  onUpgradeClick: () => void;
};

export default function GrowthBanner({ userId, plan, onUpgradeClick }: Props) {
  const [copied, setCopied] = useState(false);

  const copyLink = () => {
    const refCode = userId ? userId.slice(0, 8) : "BM2026";
    const link = `${window.location.origin}/login?ref=${refCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      {/* Kadi ya 1: Mfumo wa Kamisheni (Referral) */}
      <div className="bg-gradient-to-r from-emerald-600/30 via-teal-600/20 to-slate-900 border border-emerald-400/40 rounded-2xl p-4 shadow-lg">
        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
          🎁 PATA KAMISHENI YA TZS 2,000
        </span>
        <h3 className="text-sm font-extrabold text-white mt-2">
          Alika Rafiki Atumie BUSINESS MANAGER
        </h3>
        <p className="text-xs text-slate-300 mt-1">
          Kila mfanyabiashara unayemwalika akilipia PREMIUM, unapata kamisheni ya TZS 2,000!
        </p>
        <button
          onClick={copyLink}
          className="mt-3 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs cursor-pointer"
        >
          {copied ? "✅ Link Imenakiliwa!" : "📋 Nakili Link Yako ya Mwaliko"}
        </button>
      </div>

      {/* Kadi ya 2: Kifurushi cha PREMIUM & Malipo */}
      <div className="bg-gradient-to-r from-amber-500/30 via-orange-500/20 to-slate-900 border border-amber-400/40 rounded-2xl p-4 shadow-lg">
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full">
          ⭐ KIFURUSHI CHAKO: {plan || "FREE"}
        </span>
        <h3 className="text-sm font-extrabold text-white mt-2">
          Fungua Nguvu Zote za Biashara (TZS 10,000/mwezi)
        </h3>
        <p className="text-xs text-slate-300 mt-1">
          Pata AI Msaidizi isiyo na kikomo, mauzo bila kikomo, na ripoti za kina za faida.
        </p>
        <button
          onClick={onUpgradeClick}
          className="mt-3 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:opacity-95 text-slate-950 font-extrabold text-xs cursor-pointer"
        >
          💳 Lipia / Pandisha PREMIUM Sasa
        </button>
      </div>
    </div>
  );
}
