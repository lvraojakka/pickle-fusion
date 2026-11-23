"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseAuth } from "@/lib/supabase/supabase-client";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

type Address = {
  id: string;
  line1: string;
  line2: string | null;
  area: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
  created_at: string;
};

type AddressForm = {
  line1: string;
  line2: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

const emptyForm: AddressForm = {
  line1: "",
  line2: "",
  area: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
};

const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

async function getAccessToken() {
  const {
    data: { session },
    error,
  } = await supabaseAuth.auth.getSession();

  if (error || !session) return null;

  return session.access_token;
}

export default function AddressesPage() {
  const router = useRouter();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const savingRef = useRef(false);
  const loadAddresses = useCallback(async () => {
    setError("");

    try {
      const token = await getAccessToken();

      if (!token) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch("/api/account/addresses", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/account/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load addresses.");
      }

      setAddresses(result.addresses ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your addresses.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  function openAddForm() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      is_default: addresses.length === 0,
    });
    setNotice("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(address: Address) {
    setEditingId(address.id);
    setForm({
      line1: address.line1,
      line2: address.line2 ?? "",
      area: address.area,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      is_default: address.is_default,
    });
    setNotice("");
    setError("");
    setShowForm(true);
  }

  function updateField(field: keyof AddressForm, value: string | boolean) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();

      if (!token) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch("/api/account/addresses", {
        method: editingId ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          ...(editingId ? { id: editingId } : {}),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save address.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setNotice(editingId ? "Address updated." : "Address saved.");
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save address.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function setDefaultAddress(id: string) {
    setBusyId(id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();

      if (!token) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch("/api/account/addresses", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          action: "set_default",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to set default address.");
      }

      setNotice("Default address updated.");
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update address.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAddress(address: Address) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this saved address?",
    );

    if (!confirmed) return;

    setBusyId(address.id);
    setError("");
    setNotice("");

    try {
      const token = await getAccessToken();

      if (!token) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch(
        `/api/account/addresses?id=${encodeURIComponent(address.id)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete address.");
      }

      setNotice("Address deleted.");
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete address.",
      );
    } finally {
      setBusyId(null);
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
          <h1>Saved Addresses</h1>
          <p>Manage your delivery addresses for a smoother checkout.</p>
        </header>

        <div className="account-dashboard">
          <aside className="account-sidebar">
            <h2>My Account</h2>
            <p>Manage your shopping details.</p>

            <nav className="account-nav">
              <Link href="/account">My Profile</Link>

              <Link href="/account/orders">My Orders</Link>

              <Link href="/account/addresses" aria-current="page">
                Saved Addresses
              </Link>

              <Link href="/account/password">Change Password</Link>
            </nav>

            <div className="account-sidebar-footer">
              <button type="button" onClick={handleSignOut}>
                Log Out
              </button>
            </div>
          </aside>

          <section className="account-panel">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2>Delivery Addresses</h2>
                <p>Save up to 20 addresses.</p>
              </div>

              {!showForm && addresses.length < 20 && (
                <button className="button" type="button" onClick={openAddForm}>
                  + Add Address
                </button>
              )}
            </div>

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

            {showForm && (
              <div className="account-list-item" style={{ marginTop: 20 }}>
                <h3>{editingId ? "Edit Address" : "Add New Address"}</h3>

                <form className="account-form" onSubmit={handleSave}>
                  <label>
                    House / Flat / Building
                    <input
                      value={form.line1}
                      onChange={(e) => updateField("line1", e.target.value)}
                      maxLength={200}
                      autoComplete="address-line1"
                      required
                    />
                  </label>

                  <label>
                    Street / Landmark (optional)
                    <input
                      value={form.line2}
                      onChange={(e) => updateField("line2", e.target.value)}
                      maxLength={200}
                      autoComplete="address-line2"
                    />
                  </label>

                  <label>
                    Area / Locality
                    <input
                      value={form.area}
                      onChange={(e) => updateField("area", e.target.value)}
                      maxLength={150}
                      required
                    />
                  </label>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                      gap: 14,
                    }}
                  >
                    <label>
                      City
                      <input
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        maxLength={100}
                        autoComplete="address-level2"
                        required
                      />
                    </label>

                    <label>
                      State
                      <select
                        value={form.state}
                        onChange={(e) => updateField("state", e.target.value)}
                        autoComplete="address-level1"
                        required
                      >
                        <option value="">Select state </option>
                        {INDIAN_STATES_AND_UTS.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      PIN code
                      <input
                        value={form.pincode}
                        onChange={(e) =>
                          updateField(
                            "pincode",
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        autoComplete="postal-code"
                        maxLength={6}
                        placeholder="6-digit PIN"
                        required
                      />
                    </label>
                  </div>

                  <label
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.is_default}
                      onChange={(e) =>
                        updateField("is_default", e.target.checked)
                      }
                      style={{ width: 18, minHeight: 18 }}
                    />
                    Set as default delivery address
                  </label>

                  <div className="account-list-item-actions">
                    <button type="submit" disabled={saving}>
                      {saving
                        ? "Saving..."
                        : editingId
                          ? "Save Changes"
                          : "Save Address"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(null);
                        setForm(emptyForm);
                        setError("");
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {loading && <p role="status">Loading addresses...</p>}

            {!loading && addresses.length === 0 && !showForm && (
              <div className="account-empty" style={{ marginTop: 20 }}>
                <h3>No saved addresses</h3>
                <p>
                  Add your first delivery address to make future checkouts
                  easier.
                </p>
                <button className="button" onClick={openAddForm} type="button">
                  Add Your First Address
                </button>
              </div>
            )}

            {!loading && addresses.length > 0 && (
              <div className="account-list">
                {addresses.map((address) => (
                  <article className="account-list-item" key={address.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <h3>Delivery Address</h3>

                      {address.is_default && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: 0.5,
                            color: "var(--red)",
                            border: "1px solid var(--gold)",
                            borderRadius: 3,
                            padding: "5px 8px",
                          }}
                        >
                          DEFAULT
                        </span>
                      )}
                    </div>

                    <p>{address.line1}</p>
                    {address.line2 && <p>{address.line2}</p>}
                    <p>{address.area}</p>
                    <p>
                      {address.city}, {address.state} - {address.pincode}
                    </p>

                    <div className="account-list-item-actions">
                      <button
                        type="button"
                        onClick={() => openEditForm(address)}
                        disabled={busyId !== null}
                      >
                        Edit
                      </button>

                      {!address.is_default && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(address.id)}
                          disabled={busyId !== null}
                        >
                          {busyId === address.id
                            ? "Updating..."
                            : "Set as Default"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteAddress(address)}
                        disabled={busyId !== null}
                      >
                        {busyId === address.id ? "Please wait..." : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
