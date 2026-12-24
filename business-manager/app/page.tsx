
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./lib/supabase";

type Tab = "dashboard" | "sales" | "expenses" | "stock" | "customers" | "reports" | "ai";
type Language = "sw" | "en";

type AIMessage = {
  role: "user" | "assistant";
  content: string;
};

type Sale = {
  id: string;
  total_amount: number;
  sale_date: string;
  business_id: string;
};

type Expense = {
  id: string;
  description: string;
  amount: number;
  expense_date: string;
  business_id: string;
};

type Product = {
  id: string;
  product_name: string;
  selling_price: number;
  quantity: number;
  business_id: string;
};

type Customer = {
  id: string;
  customer_name: string;
  phone: string | null;
  business_id: string;
};

const words = {
  sw: {
    dashboard: "Dashibodi",
    sales: "Mauzo",
    expenses: "Matumizi",
    stock: "Bidhaa na Stoo",
    customers: "Wateja",
    reports: "Ripoti",
    ai: "AI Msaidizi",
    welcome: "Karibu tena",
    overview: "Simamia biashara yako kwa ufanisi zaidi",
    totalSales: "Jumla ya Mauzo",
    totalExpenses: "Jumla ya Matumizi",
    profit: "Faida Halisi",
    records: "Miamala Yote",
    addSale: "Rekodi Mauzo",
    addExpense: "Rekodi Matumizi",
    addProduct: "Ongeza Bidhaa",
    addCustomer: "Ongeza Mteja",
    amount: "Kiasi cha fedha",
    description: "Maelezo ya matumizi",
    productName: "Jina la bidhaa",
    price: "Bei ya kuuza",
    quantity: "Idadi",
    customerName: "Jina la mteja",
    phone: "Namba ya simu",
    save: "Hifadhi",
    delete: "Futa",
    noData: "Hakuna taarifa bado.",
    loading: "Inapakia...",
    logout: "Toka",
    businessName: "Jina la biashara",
    setup: "Sanidi Biashara Yako",
    create: "Anza Kutumia Mfumo",
    recentSales: "Mauzo ya hivi karibuni",
    recentExpenses: "Matumizi ya hivi karibuni",
    reportSummary: "Muhtasari wa fedha",
    error: "Kuna tatizo. Tafadhali jaribu tena.",
    saved: "Taarifa zimehifadhiwa.",
    deleted: "Taarifa zimefutwa.",
    confirmDelete: "Una uhakika unataka kufuta taarifa hii?",
    totalProducts: "Jumla ya bidhaa",
    totalCustomers: "Jumla ya wateja",
    aiWelcome: "Karibu kwa AI Msaidizi!",
    aiHint: "Uliza swali kuhusu biashara yako.",
    aiPlaceholder: "Andika swali lako hapa...",
    aiThinking: "AI anafikiri...",
    send: "Tuma",
    aiError: "Samahani, AI imeshindwa kujibu. Jaribu tena.",
  },
  en: {
    dashboard: "Dashboard",
    sales: "Sales",
    expenses: "Expenses",
    stock: "Products & Stock",
    customers: "Customers",
    reports: "Reports",
    ai: "AI Assistant",
    welcome: "Welcome back",
    overview: "Manage your business efficiently",
    totalSales: "Total Sales",
    totalExpenses: "Total Expenses",
    profit: "Net Profit",
    records: "Total Records",
    addSale: "Record Sale",
    addExpense: "Record Expense",
    addProduct: "Add Product",
    addCustomer: "Add Customer",
    amount: "Amount",
    description: "Expense description",
    productName: "Product name",
    price: "Selling price",
    quantity: "Quantity",
    customerName: "Customer name",
    phone: "Phone number",
    save: "Save",
    delete: "Delete",
    noData: "No records found yet.",
    loading: "Loading...",
    logout: "Logout",
    businessName: "Business name",
    setup: "Set Up Your Business",
    create: "Start Using System",
    recentSales: "Recent sales",
    recentExpenses: "Recent expenses",
    reportSummary: "Financial summary",
    error: "Something went wrong. Please try again.",
    saved: "Saved successfully.",
    deleted: "Deleted successfully.",
    confirmDelete: "Are you sure you want to delete this record?",
    totalProducts: "Total products",
    totalCustomers: "Total customers",
    aiWelcome: "Welcome to AI Assistant!",
    aiHint: "Ask a question about your business.",
    aiPlaceholder: "Type your question here...",
    aiThinking: "AI is thinking...",
    send: "Send",
    aiError: "Sorry, AI could not respond. Please try again.",
  },
};

export default function Home() {
  const router = useRouter();

  const [lang, setLang] = useState<Language>("sw");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [userName, setUserName] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [setupName, setSetupName] = useState("");
  const [currency, setCurrency] = useState<"TZS" | "USD">("TZS");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [saleAmount, setSaleAmount] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productQuantity, setProductQuantity] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const t = words[lang];

  const money = (amount: number) =>
    new Intl.NumberFormat(lang === "sw" ? "sw-TZ" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount || 0);

  const totalSales = useMemo(
    () => sales.reduce((sum, item) => sum + Number(item.total_amount || 0), 0),
    [sales]
  );

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [expenses]
  );

  const netProfit = totalSales - totalExpenses;

  async function loadData(id: string) {
    const results = await Promise.all([
      supabase.from("sales").select("*").eq("business_id", id).order("sale_date", { ascending: false }),
      supabase.from("expenses").select("*").eq("business_id", id).order("expense_date", { ascending: false }),
      supabase.from("products").select("*").eq("business_id", id).order("created_at", { ascending: false }),
      supabase.from("customers").select("*").eq("business_id", id).order("created_at", { ascending: false }),
    ]);

    const [s, e, p, c] = results;

    if (s.error) throw s.error;
    if (e.error) throw e.error;
    if (p.error) throw p.error;
    if (c.error) throw c.error;

    setSales((s.data || []) as Sale[]);
    setExpenses((e.data || []) as Expense[]);
    setProducts((p.data || []) as Product[]);
    setCustomers((c.data || []) as Customer[]);
  }

  useEffect(() => {
    let active = true;

    async function start() {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (!session) {
          router.replace("/login");
          return;
        }
const { data: prof } = await supabase.from("profiles").select("system_role").eq("id", session.user.id).single();
if (prof?.system_role === "super_admin") setIsSuperAdmin(true);
        if (!active) return;

        setUserName(
          session.user.user_metadata?.full_name ||
          session.user.email?.split("@")[0] ||
          "My Business"
        );

        const { data: business, error: businessError } = await supabase
          .from("businesses")
          .select("*")
          .eq("owner_id", session.user.id)
          .limit(1)
          .maybeSingle();

        if (businessError) throw businessError;

        if (business) {
          setBusinessId(business.id);
          setBusinessName(business.business_name);
          setCurrency(business.currency === "USD" ? "USD" : "TZS");
          setLang(business.language === "en" ? "en" : "sw");
          await loadData(business.id);
        }
      } catch (error) {
        console.error("Startup error:", error);
        if (active) setMessage("Could not load business information.");
      } finally {
        if (active) setLoading(false);
      }
    }

    start();

    return () => {
      active = false;
    };
  }, [router]);

  async function createBusiness() {
    if (!setupName.trim()) return;

    setSaving(true);
    setMessage("");

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("businesses")
        .insert({
          business_name: setupName.trim(),
          business_type: "General",
          currency,
          language: lang,
          owner_id: session.user.id,
        })
        .select("*")
        .single();

      if (error) throw error;

      setBusinessId(data.id);
      setBusinessName(data.business_name);
      await loadData(data.id);
      setMessage(t.saved);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    } finally {
      setSaving(false);
    }
  }

  async function addSale(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(saleAmount);

    if (!businessId || !Number.isFinite(amount) || amount <= 0) return;

    setSaving(true);

    try {
      const { error } = await supabase.from("sales").insert({
        business_id: businessId,
        total_amount: amount,
        sale_date: new Date().toISOString().slice(0, 10),
      });

      if (error) throw error;

      setSaleAmount("");
      await loadData(businessId);
      setMessage(t.saved);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    } finally {
      setSaving(false);
    }
  }

  async function addExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(expenseAmount);

    if (!businessId || !expenseDescription.trim() || !Number.isFinite(amount) || amount <= 0) return;

    setSaving(true);

    try {
      const { error } = await supabase.from("expenses").insert({
        business_id: businessId,
        description: expenseDescription.trim(),
        amount,
        expense_date: new Date().toISOString().slice(0, 10),
      });

      if (error) throw error;

      setExpenseAmount("");
      setExpenseDescription("");
      await loadData(businessId);
      setMessage(t.saved);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    } finally {
      setSaving(false);
    }
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!businessId || !productName.trim() || Number(productPrice) <= 0 || Number(productQuantity) < 0) return;

    setSaving(true);

    try {
      const { error } = await supabase.from("products").insert({
        business_id: businessId,
        product_name: productName.trim(),
        selling_price: Number(productPrice),
        quantity: Number(productQuantity),
      });

      if (error) throw error;

      setProductName("");
      setProductPrice("");
      setProductQuantity("");
      await loadData(businessId);
      setMessage(t.saved);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    } finally {
      setSaving(false);
    }
  }

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!businessId || !customerName.trim()) return;

    setSaving(true);

    try {
      const { error } = await supabase.from("customers").insert({
        business_id: businessId,
        customer_name: customerName.trim(),
        phone: customerPhone.trim() || null,
      });

      if (error) throw error;

      setCustomerName("");
      setCustomerPhone("");
      await loadData(businessId);
      setMessage(t.saved);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(
    table: "sales" | "expenses" | "products" | "customers",
    id: string
  ) {
    if (!window.confirm(t.confirmDelete)) return;

    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("id", id)
        .eq("business_id", businessId);

      if (error) throw error;

      await loadData(businessId);
      setMessage(t.deleted);
    } catch (error) {
      console.error(error);
      setMessage(t.error);
    }
  }

  async function sendAiMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const question = aiInput.trim();

    if (!question || aiLoading) return;

    if (question.length > 2000) {
      setMessage(
        lang === "sw"
          ? "Swali ni refu sana. Tafadhali lifupishe."
          : "Your question is too long. Please shorten it."
      );
      return;
    }

    setAiInput("");
    setAiLoading(true);
    setMessage("");

    setAiMessages((previous) => [
      ...previous,
      { role: "user", content: question },
    ]);

    try {
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          message: question,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed.");
      }

      setAiMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (error) {
      console.error("AI chat error:", error);

      setAiMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: t.aiError,
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const menu: { id: Tab; label: string; icon: string }[] = [
    { id: "dashboard", label: t.dashboard, icon: "🏠" },
    { id: "sales", label: t.sales, icon: "💰" },
    { id: "expenses", label: t.expenses, icon: "💸" },
    { id: "stock", label: t.stock, icon: "📦" },
    { id: "customers", label: t.customers, icon: "👥" },
    { id: "reports", label: t.reports, icon: "📊" },
    { id: "ai", label: t.ai, icon: "🤖" },
  ];

  if (loading) {
    return (
      <main className="min-h-screen bg-[#060B19] text-white flex items-center justify-center">
        {t.loading}
      </main>
    );
  }

  if (!businessId) {
    return (
      <main className="min-h-screen bg-[#060B19] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#0B1224] border border-indigo-500/30 rounded-2xl p-7">
          <h1 className="text-2xl font-bold mb-5">BUSINESS MANAGER</h1>
          <GrowthBanner userId={userId} plan={plan} onUpgradeClick={() => { setUpgradeReason("Fungua AI Msaidizi isiyo na kikomo na vipengele vyote (TZS 10,000/mwezi)."); setShowUpgrade(true); }} />
            <h2 className="text-xl font-semibold mb-2">{t.setup}</h2>

          <input
            value={setupName}
            onChange={(event) => setSetupName(event.target.value)}
            placeholder={t.businessName}
            className="w-full p-3 mb-4 rounded-lg bg-slate-800 border border-slate-700"
          />

          <select
            value={currency}
            onChange={(event) => setCurrency(event.target.value as "TZS" | "USD")}
            className="w-full p-3 mb-4 rounded-lg bg-slate-800 border border-slate-700"
          >
            <option value="TZS">TZS</option>
            <option value="USD">USD</option>
          </select>

          <select
            value={lang}
            onChange={(event) => setLang(event.target.value as Language)}
            className="w-full p-3 mb-4 rounded-lg bg-slate-800 border border-slate-700"
          >
            <option value="sw">Kiswahili</option>
            <option value="en">English</option>
          </select>

          <button
            onClick={createBusiness}
            disabled={saving}
            className="w-full p-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 font-semibold"
          >
            {saving ? t.loading : t.create}
          </button>

          {message && <p className="mt-4 text-sm text-amber-300">{message}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#060B19] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden md:flex w-64 shrink-0 flex-col bg-[#0B1224] border-r border-indigo-500/30 p-5">
          <h1 className="text-xl font-extrabold mb-1">
            BUSINESS<span className="text-blue-500">.</span>
          </h1>
          <p className="text-xs tracking-widest text-slate-400 mb-7">MANAGER</p>
          <p className="text-sm text-slate-300 mb-5">{businessName}</p>

          <nav className="space-y-2">
            {menu.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full text-left p-3 rounded-xl text-sm ${
                  tab === item.id ? "bg-blue-600" : "hover:bg-slate-800 text-slate-300"
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </nav>

{isSuperAdmin && (
  <a
    href="/admin"
    className="mt-2 block text-center px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
  >
    Super Admin
  </a>
)}
          <button onClick={logout} className="mt-auto text-left p-3 rounded-lg text-red-400 hover:bg-slate-800">
            ↪ {t.logout}
          </button>
        </aside>

        <section className="flex-1 min-w-0">
          <header className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-indigo-500/30 bg-[#0B1224]">
            <div>
              <h2 className="text-xl font-bold">{businessName}</h2>
              <p className="text-sm text-slate-400">{t.overview}</p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setLang("sw")} className={`px-3 py-2 rounded-lg text-sm ${lang === "sw" ? "bg-blue-600" : "bg-slate-800"}`}>SW</button>
              <button onClick={() => setLang("en")} className={`px-3 py-2 rounded-lg text-sm ${lang === "en" ? "bg-blue-600" : "bg-slate-800"}`}>EN</button>
          {plan !== "PREMIUM" && !isSuperAdmin && (
            <button onClick={() => { setUpgradeReason("Fungua AI Msaidizi isiyo na kikomo na vipengele vyote (TZS 10,000/mwezi)."); setShowUpgrade(true); }} className="px-3 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-xs cursor-pointer">⭐ Pandisha PREMIUM</button>
          )}
              <button onClick={logout} className="md:hidden px-3 py-2 rounded-lg bg-red-900 text-sm">{t.logout}</button>
              {isSuperAdmin && (
  <a
    href="/admin"
    className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
  >
    Super Admin
  </a>
)}
            </div>
          </header>

          <div className="md:hidden flex gap-2 overflow-x-auto p-3 border-b border-indigo-500/30">
            {menu.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`shrink-0 px-3 py-2 rounded-lg text-sm ${tab === item.id ? "bg-blue-600" : "bg-slate-800"}`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </div>

          <div className="p-5 md:p-8 max-w-6xl mx-auto">
            {message && <p className="mb-5 p-3 rounded-lg bg-slate-800 text-blue-300 text-sm">{message}</p>}

            {tab === "dashboard" && (
              <>
                <h2 className="text-2xl font-bold mb-6">{t.welcome}, {userName}</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
                  <StatCard title={t.totalSales} value={money(totalSales)} icon="💰" />
                  <StatCard title={t.totalExpenses} value={money(totalExpenses)} icon="💸" />
                  <StatCard title={t.profit} value={money(netProfit)} icon="📈" />
                  <StatCard title={t.records} value={String(sales.length + expenses.length)} icon="📋" />
                </div>

                <div className="grid lg:grid-cols-2 gap-5">
                  <div className="bg-[#0B1224] border border-indigo-500/30 rounded-2xl p-5">
                    <h3 className="font-semibold mb-4">{t.recentSales}</h3>
                    {sales.length === 0 ? <p className="text-slate-500 text-sm">{t.noData}</p> : sales.slice(0, 5).map((sale) => (
                      <div key={sale.id} className="flex justify-between border-b border-indigo-500/30 py-3 text-sm">
                        <span>{sale.sale_date}</span>
                        <strong>{money(Number(sale.total_amount))}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#0B1224] border border-indigo-500/30 rounded-2xl p-5">
                    <h3 className="font-semibold mb-4">{t.recentExpenses}</h3>
                    {expenses.length === 0 ? <p className="text-slate-500 text-sm">{t.noData}</p> : expenses.slice(0, 5).map((expense) => (
                      <div key={expense.id} className="flex justify-between gap-3 border-b border-indigo-500/30 py-3 text-sm">
                        <span className="truncate">{expense.description}</span>
                        <strong>{money(Number(expense.amount))}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "sales" && (
              <Section title={t.sales}>
                <form onSubmit={addSale} className="flex flex-wrap gap-3 mb-6">
                  <input required type="number" min="0.01" step="0.01" value={saleAmount} onChange={(event) => setSaleAmount(event.target.value)} placeholder={t.amount} className="flex-1 min-w-40 rounded-lg bg-slate-800 p-3" />
                  <button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-3 font-semibold">{saving ? t.loading : t.addSale}</button>
                </form>
                <div className="space-y-2">
                  {sales.length === 0 ? <p className="text-slate-400">{t.noData}</p> : sales.map((sale) => (
                    <RecordRow key={sale.id} title={sale.sale_date} amount={money(Number(sale.total_amount))} onDelete={() => deleteRecord("sales", sale.id)} deleteLabel={t.delete} />
                  ))}
                </div>
              </Section>
            )}

            {tab === "expenses" && (
              <Section title={t.expenses}>
                <form onSubmit={addExpense} className="grid sm:grid-cols-2 gap-3 mb-6">
                  <input required value={expenseDescription} onChange={(event) => setExpenseDescription(event.target.value)} placeholder={t.description} className="rounded-lg bg-slate-800 p-3" />
                  <input required type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} placeholder={t.amount} className="rounded-lg bg-slate-800 p-3" />
                  <button disabled={saving} className="sm:col-span-2 rounded-lg bg-blue-600 p-3 font-semibold">{saving ? t.loading : t.addExpense}</button>
                </form>
                {expenses.length === 0 ? <p className="text-slate-400">{t.noData}</p> : expenses.map((expense) => (
                  <RecordRow key={expense.id} title={expense.description} amount={money(Number(expense.amount))} onDelete={() => deleteRecord("expenses", expense.id)} deleteLabel={t.delete} />
                ))}
              </Section>
            )}

            {tab === "stock" && (
              <Section title={t.stock}>
                <form onSubmit={addProduct} className="grid sm:grid-cols-3 gap-3 mb-6">
                  <input required value={productName} onChange={(event) => setProductName(event.target.value)} placeholder={t.productName} className="rounded-lg bg-slate-800 p-3" />
                  <input required type="number" min="0.01" step="0.01" value={productPrice} onChange={(event) => setProductPrice(event.target.value)} placeholder={t.price} className="rounded-lg bg-slate-800 p-3" />
                  <input required type="number" min="0" step="1" value={productQuantity} onChange={(event) => setProductQuantity(event.target.value)} placeholder={t.quantity} className="rounded-lg bg-slate-800 p-3" />
                  <button disabled={saving} className="sm:col-span-3 rounded-lg bg-blue-600 p-3 font-semibold">{saving ? t.loading : t.addProduct}</button>
                </form>
                {products.length === 0 ? <p className="text-slate-400">{t.noData}</p> : products.map((product) => (
                  <RecordRow key={product.id} title={`${product.product_name} • ${product.quantity} ${t.quantity}`} amount={money(Number(product.selling_price))} onDelete={() => deleteRecord("products", product.id)} deleteLabel={t.delete} />
                ))}
              </Section>
            )}

            {tab === "customers" && (
              <Section title={t.customers}>
                <form onSubmit={addCustomer} className="grid sm:grid-cols-2 gap-3 mb-6">
                  <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder={t.customerName} className="rounded-lg bg-slate-800 p-3" />
                  <input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder={t.phone} className="rounded-lg bg-slate-800 p-3" />
                  <button disabled={saving} className="sm:col-span-2 rounded-lg bg-blue-600 p-3 font-semibold">{saving ? t.loading : t.addCustomer}</button>
                </form>
                {customers.length === 0 ? <p className="text-slate-400">{t.noData}</p> : customers.map((customer) => (
                  <RecordRow key={customer.id} title={`${customer.customer_name} • ${customer.phone || "—"}`} amount="" onDelete={() => deleteRecord("customers", customer.id)} deleteLabel={t.delete} />
                ))}
              </Section>
            )}

            {tab === "reports" && (
              <Section title={t.reportSummary}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <StatCard title={t.totalSales} value={money(totalSales)} icon="💰" />
                  <StatCard title={t.totalExpenses} value={money(totalExpenses)} icon="💸" />
                  <StatCard title={t.profit} value={money(netProfit)} icon="📊" />
                  <StatCard title={t.totalProducts} value={String(products.length)} icon="📦" />
                  <StatCard title={t.totalCustomers} value={String(customers.length)} icon="👥" />
                </div>
                <p className="text-xs text-slate-400 mt-5">
                  {lang === "sw"
                    ? "Faida ni mauzo yaliyorekodiwa ukitoa matumizi yaliyorekodiwa. Haijumuishi gharama ambazo hazijaingizwa."
                    : "Profit is recorded sales minus recorded expenses. It excludes costs that have not been entered."}
                </p>
              </Section>
            )}

            {tab === "ai" && (
              <Section title={t.ai}>
                <div className="flex flex-col gap-4">
                  <div className="bg-[#060B19] border border-indigo-500/30 rounded-xl p-4 flex items-center gap-3">
                    <div className="text-4xl">🤖</div>
                    <div>
                      <h3 className="font-bold text-lg">BUSINESS MANAGER AI</h3>
                      <p className="text-xs text-green-400">AI Assistant</p>
                    </div>
                  </div>

                  <div className="min-h-72 max-h-[500px] overflow-y-auto bg-[#060B19] border border-indigo-500/30 rounded-xl p-4 space-y-4">
                    {aiMessages.length === 0 && (
                      <div className="text-center py-12">
                        <div className="text-5xl mb-4">🤖</div>
                        <h3 className="font-semibold mb-2">{t.aiWelcome}</h3>
                        <p className="text-sm text-slate-400">{t.aiHint}</p>
                      </div>
                    )}

                    {aiMessages.map((item, index) => (
                      <div
                        key={index}
                        className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[85%] rounded-xl p-3 text-sm whitespace-pre-wrap ${
                          item.role === "user" ? "bg-blue-600" : "bg-slate-800"
                        }`}>
                          {item.content}
                        </div>
                      </div>
                    ))}

                    {aiLoading && (
                      <p className="text-sm text-blue-400">{t.aiThinking}</p>
                    )}
                  </div>

                  <form onSubmit={sendAiMessage} className="flex gap-2">
                    <input
                      value={aiInput}
                      onChange={(event) => setAiInput(event.target.value)}
                      placeholder={t.aiPlaceholder}
                      disabled={aiLoading}
                      className="flex-1 min-w-0 rounded-xl bg-slate-800 border border-slate-700 p-3 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading || !aiInput.trim()}
                      className="rounded-xl bg-blue-600 px-5 font-semibold disabled:opacity-50"
                    >
                      {aiLoading ? "..." : t.send}
                    </button>
                  </form>

                  <p className="text-xs text-slate-500">
                    {lang === "sw"
                      ? "Usiweke nywila, API keys au taarifa binafsi za wateja kwenye mazungumzo."
                      : "Do not enter passwords, API keys or customers' personal information in the chat."}
                  </p>
                </div>
              </Section>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-[#0B1224] border border-indigo-500/30 rounded-2xl p-5">
      <h2 className="text-2xl font-bold mb-6">{title}</h2>
      {children}
    </div>
  );
}

function RecordRow({
  title,
  amount,
  onDelete,
  deleteLabel,
}: {
  title: string;
  amount: string;
  onDelete: () => void;
  deleteLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-indigo-500/30 py-3 text-sm">
      <span className="min-w-0 break-words">{title}</span>
      <div className="flex items-center gap-3 shrink-0">
        <strong>{amount}</strong>
        <button onClick={onDelete} className="text-red-400 hover:text-red-300">
          {deleteLabel}
        </button>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <div className="bg-[#0B1224] border border-indigo-500/30 rounded-2xl p-5">
      <div className="flex justify-between items-center mb-3">
        <p className="text-sm text-slate-400">{title}</p>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-xl sm:text-2xl font-bold break-words">{value}</p>
    </div>
  );
}
