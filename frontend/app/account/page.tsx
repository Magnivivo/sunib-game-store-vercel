"use client";

import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { AccountSkeleton } from "@/components/PageSkeleton";
import { formatComputedAge, formatRupiah, getInitials } from "@/lib/format";
import { useStore } from "@/lib/store";

function RequiredMark() {
  return (
    <span className="ml-0.5 text-[#f87171]" aria-hidden="true">
      *
    </span>
  );
}

function AccountPageContent() {
  const { user, orders, updateProfile } = useStore();
  const [activeTab, setActiveTab] = useState<"details" | "orders">("details");

  const [username, setUsername] = useState(user.username);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [surname, setSurname] = useState(user.surname);
  const [phone, setPhone] = useState(user.phone);
  const [country, setCountry] = useState(user.country);
  const [gender, setGender] = useState<"M" | "F">(user.gender);
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");

  useEffect(() => {
    setUsername(user.username);
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setSurname(user.surname);
    setPhone(user.phone);
    setCountry(user.country);
    setGender(user.gender);
    setDateOfBirth(user.dateOfBirth);
  }, [user]);

  const displayedAge = formatComputedAge(
    dateOfBirth === user.dateOfBirth ? user.computedAge : undefined,
    dateOfBirth
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice("");
    setErrorNotice("");
    setIsSaving(true);

    const res = await updateProfile({
      username: username.trim().replace(/^@/, ""),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      surname: surname.trim(),
      phone: phone.trim(),
      country: country.trim(),
      gender,
      dateOfBirth,
    });

    setIsSaving(false);
    if (!res.ok) {
      setErrorNotice(res.error ?? "Failed to save profile changes.");
      return;
    }

    setSavedNotice("Changes saved.");
    setTimeout(() => setSavedNotice(""), 2500);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        {/* Profile Header Card */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#2e3262] text-xl font-extrabold text-white sm:h-20 sm:w-20 sm:text-2xl">
              {getInitials(`${user.firstName} ${user.lastName}`)}
            </span>
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-extrabold text-white sm:text-3xl">
                {user.firstName} {user.lastName}
              </h1>
              <p className="mt-1 break-words text-sm text-[#a1a1aa]">
                @{user.username} • {user.country} • Member since {user.memberSince}
              </p>
            </div>
          </div>

          {user.isVerified ? (
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32] px-4 py-1.5 text-xs font-semibold text-[#34d399]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Account
            </Link>
          ) : (
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#92400e] bg-[#3b2610] px-4 py-1.5 text-xs font-semibold text-[#fbbf24]"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Verify Email
            </Link>
          )}
        </section>

        {/* Tabs */}
        <div className="mt-8 flex items-center gap-5 overflow-x-auto border-b border-[#343438] sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap pb-3.5 text-sm font-semibold transition-colors ${
              activeTab === "details"
                ? "text-[#a5adff]"
                : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            Account Details
            {activeTab === "details" && (
              <span className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-[#8b95f6]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap pb-3.5 text-sm font-semibold transition-colors ${
              activeTab === "orders"
                ? "text-[#a5adff]"
                : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            Order &amp; Payment History
            {activeTab === "orders" && (
              <span className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-[#8b95f6]" />
            )}
          </button>
        </div>

        {/* Tab Body */}
        {activeTab === "details" ? (
          <form
            onSubmit={handleSave}
            className="mt-7 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:p-7"
          >
            <p className="mb-5 text-xs text-[#a1a1aa]">
              Fields marked with <span className="text-[#f87171]">*</span> are required.
            </p>

            {/* Identity */}
            <div>
              <h2 className="border-b border-[#3a3a3d] pb-3 text-lg font-bold text-white">
                Identity
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acc-username"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Username
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="^[a-zA-Z0-9_.-]+$"
                    title="3–50 characters: letters, numbers, underscores, dots, or hyphens"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-first"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    First Name
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-first"
                    type="text"
                    required
                    maxLength={100}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-last"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Last Name
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-last"
                    type="text"
                    required
                    maxLength={100}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-surname"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Surname
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-surname"
                    type="text"
                    required
                    maxLength={100}
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="mt-8">
              <h2 className="border-b border-[#3a3a3d] pb-3 text-lg font-bold text-white">
                Contact
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acc-email"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Email (Read-Only)
                  </label>
                  <input
                    id="acc-email"
                    type="email"
                    readOnly
                    value={user.email}
                    className="mt-1.5 h-11 w-full cursor-not-allowed rounded-xl border border-[#3a3a3d] bg-[#36363c] px-4 text-base text-[#c4c4cc] outline-none sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-phone"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Phone
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-phone"
                    type="tel"
                    required
                    minLength={6}
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="acc-country"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Country
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-country"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Personal */}
            <div className="mt-8">
              <h2 className="border-b border-[#3a3a3d] pb-3 text-lg font-bold text-white">
                Personal
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <span className="block text-xs font-semibold text-[#d4d4d8]">
                    Gender
                    <RequiredMark />
                  </span>
                  <div className="mt-1.5 grid h-11 grid-cols-2 overflow-hidden rounded-xl border border-[#44444a] bg-[#202022]">
                    <button
                      type="button"
                      onClick={() => setGender("M")}
                      className={`cursor-pointer text-sm font-bold transition-colors ${
                        gender === "M"
                          ? "bg-[#9aa3ff] text-[#111113]"
                          : "text-[#d4d4d8] hover:text-white"
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("F")}
                      className={`cursor-pointer text-sm font-bold transition-colors ${
                        gender === "F"
                          ? "bg-[#9aa3ff] text-[#111113]"
                          : "text-[#d4d4d8] hover:text-white"
                      }`}
                    >
                      F
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="acc-dob"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Date of Birth
                    <RequiredMark />
                  </label>
                  <input
                    id="acc-dob"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-age"
                    className="block text-xs font-semibold text-[#d4d4d8]"
                  >
                    Computed Age (Server)
                  </label>
                  <input
                    id="acc-age"
                    type="text"
                    readOnly
                    value={displayedAge}
                    className="mt-1.5 h-11 w-full cursor-not-allowed rounded-xl border border-[#3a3a3d] bg-[#36363c] px-4 text-base text-[#c4c4cc] outline-none sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#3a3a3d] pt-6">
              <div>
                {errorNotice && (
                  <span className="text-sm font-medium text-[#f87171]">
                    {errorNotice}
                  </span>
                )}
                {savedNotice && (
                  <span className="text-sm font-medium text-[#34d399]">
                    {savedNotice}
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={isSaving}
                className="cursor-pointer rounded-xl bg-[#ffd000] px-7 py-3 text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <section className="mt-7 overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628]">
            {orders.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#a1a1aa]">
                No orders yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-[#3a3a3d] bg-[#202022] text-xs font-semibold tracking-wider text-[#a1a1aa] uppercase">
                    <tr>
                      <th className="px-6 py-4">Order ID</th>
                      <th className="px-6 py-4">Game</th>
                      <th className="px-6 py-4">Publisher</th>
                      <th className="px-6 py-4">Method</th>
                      <th className="px-6 py-4">Date &amp; Time (ASC)</th>
                      <th className="px-6 py-4 text-right">Amount</th>
                      <th className="px-6 py-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#343438]">
                    {[...orders]
                      .sort(
                        (a, b) =>
                          a.purchasedAt.localeCompare(b.purchasedAt) ||
                          a.orderId.localeCompare(b.orderId)
                      )
                      .map((order) => (
                        <tr key={order.orderId} className="hover:bg-[#2c2c30]">
                          <td className="px-6 py-4 font-mono text-xs text-[#d4d4d8]">
                            <Link
                              href={`/order/games/${order.gameId}`}
                              className="hover:text-[#a5adff] hover:underline"
                            >
                              {order.orderId}
                            </Link>
                          </td>
                          <td className="px-6 py-4 font-semibold text-white">
                            <Link
                              href={`/order/games/${order.gameId}`}
                              className="inline-flex items-center gap-2 hover:text-[#a5adff]"
                            >
                              <span>{order.gameTitle}</span>
                              <span className="text-xs font-normal text-[#8b95f6]">
                                View receipt →
                              </span>
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-[#a1a1aa]">
                            {order.publisherName}
                          </td>
                          <td className="px-6 py-4 text-[#d4d4d8]">
                            {order.paymentMethod === "credit_card"
                              ? "Credit Card"
                              : order.paymentMethod === "e_wallet"
                                ? "E-Wallet"
                                : order.paymentMethod}
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-[#a1a1aa]">
                            {order.purchasedAt}
                          </td>
                          <td className="px-6 py-4 text-right font-bold text-white">
                            {formatRupiah(order.amountPaid)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="rounded-full border border-[#1f6b56] bg-[#143d32] px-2.5 py-0.5 text-xs font-semibold text-[#34d399]">
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard fallback={<AccountSkeleton />}>
      <AccountPageContent />
    </AuthGuard>
  );
}
