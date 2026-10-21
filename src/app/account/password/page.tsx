"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (newPassword.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    setSaving(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabaseAuth.auth.getSession();

      if (sessionError || !session?.user.email) {
        router.replace("/account/login");
        return;
      }

      // Verify the current password first.
      const { error: verifyError } = await supabaseAuth.auth.signInWithPassword(
        {
          email: session.user.email,
          password: currentPassword,
        },
      );

      if (verifyError) {
        setError("Your current password is incorrect.");
        return;
      }

      const { error: updateError } = await supabaseAuth.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setNotice("Your password has been updated successfully.");
    } catch {
      setError("Unable to update your password. Please try again.");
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

  return (
    <main className="account-page">
      <div className="account-container">
        <header className="account-heading">
          <p className="account-eyebrow">PICKLE FUSION</p>
          <h1>Change Password</h1>
          <p>Update your password to keep your account secure.</p>
        </header>

        <div className="account-dashboard">
          <aside className="account-sidebar">
            <h2>Account Settings</h2>
            <p>Manage your shopping account.</p>

            <nav className="account-nav">
              <Link href="/account">My Profile</Link>
              <Link href="/account/orders">My Orders</Link>
              <Link href="/account/addresses">Saved Addresses</Link>
              <Link href="/account/password" aria-current="page">
                Change Password
              </Link>{" "}
            </nav>

            <div className="account-sidebar-footer">
              <button type="button" onClick={handleSignOut}>
                Log Out
              </button>
            </div>
          </aside>

          <section className="account-panel">
            <h2>Change Password</h2>
            <p>Choose a strong password to keep your account secure.</p>

            {error && (
              <div
                className="account-message account-message--error"
                role="alert"
              >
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

            <form className="account-form" onSubmit={handleSubmit}>
              <label>
                Current password *
                <div className="password-input-wrap">
                  <input
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-visibility-toggle"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label={
                      showCurrent
                        ? "Hide current password"
                        : "Show current password"
                    }
                  >
                    {showCurrent ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              <label>
                New password *
                <div className="password-input-wrap">
                  <input
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-visibility-toggle"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={
                      showNew ? "Hide new password" : "Show new password"
                    }
                  >
                    {showNew ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                <span className="account-field-help">
                  Must be at least 8 characters long.
                </span>
              </label>

              <label>
                Confirm new password *
                <div className="password-input-wrap">
                  <input
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-visibility-toggle"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={
                      showConfirm
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              <div className="account-password-actions">
                <button className="button" type="submit" disabled={saving}>
                  {saving ? "Updating..." : "Update Password"}
                </button>
                <Link href="/account" className="cancel-button">
                  Cancel
                </Link>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
