
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";


export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("Authorization");

    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Please sign in first." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    if (!supabaseUrl || !supabaseKey || !geminiKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please sign in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const message = body.message;

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long." },
        { status: 400 }
      );
    }

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id, business_name, currency")
      .eq("owner_id", userData.user.id)
      .limit(1)
      .maybeSingle();

    if (businessError) throw businessError;

    if (!business) {
      return NextResponse.json(
        { error: "No business account was found." },
        { status: 404 }
      );
    }

    const [
      salesResult,
      expensesResult,
      productsResult,
      customersResult,
    ] = await Promise.all([
      supabase
        .from("sales")
        .select("total_amount")
        .eq("business_id", business.id),

      supabase
        .from("expenses")
        .select("amount")
        .eq("business_id", business.id),

      supabase
        .from("products")
        .select("product_name, quantity, selling_price")
        .eq("business_id", business.id)
        .limit(30),

      supabase
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("business_id", business.id),
    ]);

    if (salesResult.error) throw salesResult.error;
    if (expensesResult.error) throw expensesResult.error;
    if (productsResult.error) throw productsResult.error;
    if (customersResult.error) throw customersResult.error;

    const sales = salesResult.data || [];
    const expenses = expensesResult.data || [];
    const products = productsResult.data || [];

    const totalSales = sales.reduce(
      (sum, item) => sum + Number(item.total_amount || 0),
      0
    );

    const totalExpenses = expenses.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    const profit = totalSales - totalExpenses;

    const businessSummary = {
      businessName: business.business_name,
      currency: business.currency,
      totalSales,
      totalExpenses,
      recordedProfit: profit,
      numberOfSales: sales.length,
      numberOfExpenses: expenses.length,
      numberOfProducts: products.length,
      numberOfCustomers: customersResult.count || 0,
      products: products.map((product) => ({
        name: product.product_name,
        quantity: product.quantity,
        sellingPrice: product.selling_price,
      })),
    };

    const ai = new GoogleGenAI({
      apiKey: geminiKey,
    });

    const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",

      contents: message.trim(),

      config: {
        systemInstruction: `
You are BUSINESS MANAGER AI.

You are a professional business management assistant.

Your responsibilities:
- Business management advice.
- Sales and expense analysis.
- Profit and loss explanations.
- Stock and inventory analysis.
- Business reports.
- Financial education.
- Business planning.

LANGUAGE:
- Reply in Kiswahili when the user writes in Kiswahili.
- Reply in English when the user writes in English.
- Be clear, friendly and professional.

AUTHENTICATED BUSINESS DATA:

${JSON.stringify(businessSummary)}

IMPORTANT RULES:
- Use the supplied business data when answering business questions.
- Never invent financial figures.
- Recorded profit means recorded sales minus recorded expenses only.
- Never reveal another user's business information.
- Never claim to have changed database records.
- Explain when information is missing.
- Do not request passwords or API keys.
- Give practical and understandable business advice.
        `,

        maxOutputTokens: 600,
      },
    });

    const reply = response.text;

    if (!reply) {
      throw new Error("Gemini returned an empty response.");
    }

    return NextResponse.json({ reply });

  } catch (error) {
    console.error("Gemini AI Assistant error:", error);

    return NextResponse.json(
      {
        error: "AI Assistant is temporarily unavailable. Please try again.",
      },
      { status: 500 }
    );
  }
}
