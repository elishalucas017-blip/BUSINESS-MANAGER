"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function TestConnection() {
  const [status, setStatus] = useState("Testing connection...");

  useEffect(() => {
    async function testConnection() {
      const { error } = await supabase
        .from("businesses")
        .select("id")
        .limit(1);

      if (error) {
        setStatus("Connection test failed: " + error.message);
      } else {
        setStatus("Supabase connection successful!");
      }
    }

    testConnection();
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="rounded-xl border p-8 text-center">
        <h1 className="text-2xl font-bold mb-4">
          BUSINESS MANAGER
        </h1>
        <p>{status}</p>
      </div>
    </main>
  );
}