"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  businessId: string;
  userId: string;
  reason?: string;
};

export default function UpgradeModal({ isOpen, onClose, businessId, userId, reason }: Props) {
  const [method, setMethod] = useState("CRDB Lipa Namba");
  const [phone, setPhone] = useState("");
  const [txRef, setTxRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !txRef.trim()) {
      alert("Tafadhali jaza namba yako ya simu na namba ya muamala (Transaction ID).");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("subscription_payments").insert([
      {
        business_id: businessId,
        user_id: userId,
        amount: 10000,
        status: "pending",
        payment_method: method,
        phone_number: phone.trim(),
        transaction_ref: txRef.trim().toUpperCase(),
      },
    ]);

    setLoading(false);
    if (error) {
      alert("Imeshindwa kutuma taarifa: " + error.message);
    } else {
      setSent(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 text-slate-100 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <span className="text-xs font-bold uppercase text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full">
              PANDISHA KWENDA PREMIUM
            </span>
            <h2 className="text-xl font-extrabold text-white mt-1.5">
              TZS 10,000 / Mwezi
            </h2>
            {reason && <p className="text-xs text-amber-300 mt-1">{reason}</p>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-lg font-bold px-2 cursor-pointer">
            ✕
          </button>
        </div>

        {sent ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center space-y-3">
            <p className="text-emerald-400 font-bold text-base">✅ Uthibitisho wa Malipo Umetumwa!</p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Asante! Malipo yako (Ref: <strong>{txRef.toUpperCase()}</strong>) yamepokelewa. Akaunti yako itapandishwa kwenda <strong>PREMIUM</strong> ndani ya dakika chache baada ya uhakiki.
            </p>
            <button onClick={() => { setSent(false); onClose(); }} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer">
              Sawa, Funga
            </button>
          </div>
        ) : (
          <>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
              <p className="font-bold text-amber-400 uppercase">Chagua Njia ya Kulipa TZS 10,000:</p>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <p className="font-bold text-white">1. CRDB Lipa Namba: <span className="text-amber-300">11276561</span></p>
                <p className="text-slate-400">Jina: ELISHA LUCAS JIGEGA</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <p className="font-bold text-white">2. Vodacom (M-Pesa): <span className="text-emerald-400">+255 760 260 505</span></p>
                <p className="text-slate-400">Jina: ELISHA LUCAS PAUL</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <p className="font-bold text-white">3. Mixx by Yas: <span className="text-blue-400">+255 650 706 165</span></p>
                <p className="text-slate-400">Jina: ELISHA LUCAS PAUL</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Njia Uliyotumia Kulipa</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                >
                  <option value="CRDB Lipa Namba">CRDB Lipa Namba (11276561)</option>
                  <option value="Vodacom M-Pesa">Vodacom M-Pesa (0760260505)</option>
                  <option value="Mixx by Yas">Mixx by Yas (0650706165)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Namba Yako ya Simu Iliyolipia</label>
                <input
                  type="tel"
                  placeholder="Mfano: 0755123456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Namba ya Muamala (Transaction ID / Ref)</label>
                <input
                  type="text"
                  placeholder="Mfano: BI84920X71"
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white uppercase"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer disabled:opacity-50"
              >
                {loading ? "Inatuma uthibitisho..." : "Tuma Uthibitisho wa Malipo"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
