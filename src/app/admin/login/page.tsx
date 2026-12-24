"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed. Invalid admin credentials.");
      }

      router.push("/admin");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 px-4 py-10">
      <div className="step-in w-full max-w-md rounded-2xl bg-white p-6 sm:p-8">
        <img src="/logo-admin.jpg" alt="Mustafa Mobiles Group" className="h-14 w-14 rounded-full object-cover" />
        <h1 className="mt-5 text-3xl font-extrabold text-navy-900">Mustafa Mobiles admin</h1>
        <p className="mt-1 text-sm text-slate-600">Authorized store personnel only.</p>

        {error && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-email" className="field-label">Admin email</label>
            <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="admin-password" className="field-label">Password</label>
              <button
                type="button"
                onClick={() => alert("For security, admin password resets must be performed by the system administrator directly via database or server console.")}
                className="-mt-3 min-h-11 text-sm font-semibold text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying credentials...
              </>
            ) : (
              "Sign in to dashboard"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
