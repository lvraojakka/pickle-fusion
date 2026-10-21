"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";

type Profile = {
  name: string;
  email: string;
  phone: string;
};

export default function AccountPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile>({
    name: "",
    email: "",
    phone: "",
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabaseAuth.auth.getSession();

        if (sessionError || !session) {
          router.replace("/account/login");
          return;
        }

        const response = await fetch("/api/account/profile", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || `Profile request failed (${response.status}).`,
          );
        }
        if (!active) return;

        const nextProfile = {
          name: result.profile.fullName || "",
          email: result.profile.email || "",
          phone: result.profile.phone || "",
        };

        setProfile(nextProfile);
        setFullName(nextProfile.name);
        setPhone(nextProfile.phone);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load your account.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const {
        data: { session },
      } = await supabaseAuth.auth.getSession();

      if (!session) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          phone,
        }),
      });

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/account/login");
        return;
      }

      if (!response.ok) {
        throw new Error(result.error || "Unable to save your profile.");
      }

      const nextProfile = {
        name: result.profile.fullName || "",
        email: result.profile.email || "",
        phone: result.profile.phone || "",
      };

      setProfile(nextProfile);
      setFullName(nextProfile.name);
      setPhone(nextProfile.phone);
      setNotice("Your profile has been updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    const { error: signOutError } = await supabaseAuth.auth.signOut();

    if (signOutError) {
      setError("Unable to sign out. Please try again.");
      return;
    }

    router.replace("/account/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="account-page">
        <div className="account-container">
          <p>Loading your account...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="account-page">
      <div className="account-container">
        <header className="account-heading">
          <p className="account-eyebrow">PICKLE FUSION</p>
          <h1>My Account</h1>
          <p>Manage your personal details and account information.</p>
        </header>

        {error && (
          <div className="account-message account-message--error" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div
            className="account-message account-message--success"
            role="status"
          >
            {notice}
          </div>
        )}

        <div className="account-dashboard">
          <aside className="account-sidebar">
            <h2>{profile.name || "Customer"}</h2>
            <p>{profile.email}</p>

            <nav className="account-nav">
              <Link href="/account" aria-current="page">
                My Profile
              </Link>

              <Link href="/account/orders">My Orders</Link>

              <Link href="/account/addresses">Saved Addresses</Link>

              <Link href="/account/password">Change Password</Link>
            </nav>

            <div className="account-sidebar-footer">
              <button type="button" onClick={handleSignOut}>
                Log Out
              </button>
            </div>
          </aside>

          <section className="account-panel">
            <h2>Profile Overview</h2>
            <p>Edit your personal details below.</p>

            <form className="account-form" onSubmit={handleSave}>
              <label>
                Full name
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={20}
                  autoComplete="tel"
                  placeholder="Enter phone number"
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  value={profile.email}
                  readOnly
                  autoComplete="email"
                  aria-describedby="account-email-note"
                />
              </label>

              <p id="account-email-note">
                To change your login email, a separate email verification
                process is required.
              </p>

              <button className="button" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
