"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error: loginError } = await supabaseAuth.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) {
        setError(
          loginError.message === "Invalid login credentials"
            ? "Incorrect email or password. Please try again."
            : loginError.message,
        );
        return;
      }

      router.replace("/account");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="account-page">
      <div className="account-container">
        <div className="account-heading">
          <p className="account-eyebrow">WELCOME BACK</p>
          <h1>Your Pickle Fusion Account</h1>
          <p>
            Sign in to view your orders, manage your delivery addresses, and
            keep your shopping experience in one place.
          </p>
        </div>

        <section className="account-auth">
          <h2>Sign in</h2>
          <p>Enter your email and password to continue.</p>

          {error && (
            <div
              className="account-message account-message--error"
              role="alert"
            >
              {error}
            </div>
          )}

          <form className="account-form" onSubmit={handleLogin}>
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>

            <button className="button" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="account-switch">
            Don&apos;t have an account?{" "}
            <Link href="/account/signup">Create an account</Link>
          </p>

          <p className="account-switch">
            <Link href="/">Continue shopping</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
