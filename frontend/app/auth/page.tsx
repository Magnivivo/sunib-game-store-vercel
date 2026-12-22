"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Circle, Eye, EyeOff, Globe } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthSkeleton } from "@/components/PageSkeleton";
import { SunibLogo } from "@/components/SunibLogo";
import { validatePasswordComplexity } from "@/lib/format";
import { useStore } from "@/lib/store";

function RequiredMark() {
  return (
    <span className="ml-0.5 text-[#f87171]" aria-hidden="true">
      *
    </span>
  );
}

function AuthCardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "signup" ? "signup" : "login";
  const { isHydrated, isAuthenticated, user, login, signUp } = useStore();
  const redirectTargetRef = useRef<string | null>(null);

  const [tab, setTab] = useState<"login" | "signup">(initialTab);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Log In fields
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Sign Up fields
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [gender, setGender] = useState<"M" | "F">("M");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (isHydrated && isAuthenticated && !redirectTargetRef.current) {
      router.replace(user.isVerified ? "/" : "/verify");
    }
  }, [isHydrated, isAuthenticated, user.isVerified, router]);

  if (!isHydrated || (isAuthenticated && !redirectTargetRef.current)) {
    return <AuthSkeleton />;
  }

  const passwordStatus = validatePasswordComplexity(password);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !loginPassword.trim()) {
      setError("Please enter your username/email and password.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    redirectTargetRef.current = "/verify";
    const res = await login(identifier, loginPassword);
    setIsSubmitting(false);

    if (!res.ok) {
      redirectTargetRef.current = null;
      setError(res.error ?? "Invalid username/email or password.");
      return;
    }
    router.replace(res.data?.requiresVerification ? "/verify" : "/");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordStatus.isValid) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special symbol."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    redirectTargetRef.current = "/verify";
    const res = await signUp({
      username: username.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      surname: surname.trim(),
      email: email.trim(),
      phone: phone.trim(),
      country: country.trim(),
      gender,
      dateOfBirth,
      password,
      confirmPassword,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      redirectTargetRef.current = null;
      setError(res.error ?? "Failed to create account.");
      return;
    }
    router.replace("/verify");
  };

  const passwordRules = [
    { label: "At least 8 characters", met: passwordStatus.checks.minLength },
    { label: "Uppercase letter (A–Z)", met: passwordStatus.checks.hasUppercase },
    { label: "Lowercase letter (a–z)", met: passwordStatus.checks.hasLowercase },
    { label: "Number (0–9)", met: passwordStatus.checks.hasNumber },
    { label: "Special symbol (!@#$...)", met: passwordStatus.checks.hasSpecial },
  ];

  return (
    <div className="grid w-full max-w-[1040px] grid-cols-1 overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628] shadow-2xl md:grid-cols-[1fr_1.4fr]">
      {/* Left Brand Panel */}
      <div className="flex flex-col justify-center bg-[radial-gradient(ellipse_at_top_left,_#313669_0%,_#27293c_45%,_#252528_95%)] p-6 sm:p-10">
        <Link href="/" className="w-fit">
          <SunibLogo className="h-14 w-auto sm:h-16" />
        </Link>

        <span className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#1f6b56] bg-[#143d32]/90 px-3.5 py-1 text-xs font-semibold text-[#34d399] sm:mt-8">
          <Globe className="h-3.5 w-3.5" />
          SDG 8 Creative Economy
        </span>

        <h1 className="mt-5 text-3xl leading-[1.15] font-extrabold tracking-tight text-white sm:mt-6 sm:text-4xl">
          Discover and support game studios worldwide.
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-[#a1a1aa]">
          Access your PC game library, manage your wishlist, and purchase digital licenses with instant delivery.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="p-5 sm:p-8 md:p-10">
        {/* Segmented Tab Switch */}
        <div className="grid grid-cols-2 rounded-xl border border-[#3a3a3d] bg-[#202022] p-1">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError("");
            }}
            className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "login"
                ? "bg-[#3f3f44] text-white"
                : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signup");
              setError("");
            }}
            className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "signup"
                ? "bg-[#3f3f44] text-white"
                : "text-[#a1a1aa] hover:text-white"
            }`}
          >
            Sign Up
          </button>
        </div>

        {tab === "login" ? (
          <form onSubmit={handleLogin} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-[#e4e4e7]"
              >
                Email or Username
                <RequiredMark />
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                placeholder="Enter your username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] px-4 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#e4e4e7]"
              >
                Password
                <RequiredMark />
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#44444a] bg-[#202022] pr-11 pl-4 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#a1a1aa] hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-[#f87171]">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full cursor-pointer rounded-xl bg-[#ffd000] text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Logging In..." : "Log In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="mt-6 space-y-5">
            <p className="text-xs text-[#a1a1aa]">
              All fields marked with <span className="text-[#f87171]">*</span> are required and will appear on your Account Details page.
            </p>

            {/* Identity */}
            <div>
              <h2 className="border-b border-[#3a3a3d] pb-2 text-base font-bold text-white">
                Identity
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="su-username"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Username
                    <RequiredMark />
                  </label>
                  <input
                    id="su-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="^[a-zA-Z0-9_.-]+$"
                    title="3–50 characters: letters, numbers, underscores, dots, or hyphens"
                    placeholder="Choose a username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="su-first"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    First Name
                    <RequiredMark />
                  </label>
                  <input
                    id="su-first"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Enter first name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="su-last"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Last Name
                    <RequiredMark />
                  </label>
                  <input
                    id="su-last"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Enter last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="su-surname"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Surname
                    <RequiredMark />
                  </label>
                  <input
                    id="su-surname"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Enter surname"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Contact */}
            <div>
              <h2 className="border-b border-[#3a3a3d] pb-2 text-base font-bold text-white">
                Contact
              </h2>
              <div className="mt-3.5 space-y-3.5">
                <div>
                  <label
                    htmlFor="su-email"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Email
                    <RequiredMark />
                  </label>
                  <input
                    id="su-email"
                    type="email"
                    required
                    maxLength={100}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="su-phone"
                      className="block text-xs font-semibold text-[#e4e4e7]"
                    >
                      Phone
                      <RequiredMark />
                    </label>
                    <input
                      id="su-phone"
                      type="tel"
                      required
                      minLength={6}
                      maxLength={30}
                      placeholder="+62 812-3456-7890"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="su-country"
                      className="block text-xs font-semibold text-[#e4e4e7]"
                    >
                      Country
                      <RequiredMark />
                    </label>
                    <input
                      id="su-country"
                      type="text"
                      required
                      minLength={2}
                      maxLength={50}
                      placeholder="Enter country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Personal */}
            <div>
              <h2 className="border-b border-[#3a3a3d] pb-2 text-base font-bold text-white">
                Personal
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#e4e4e7]">
                    Gender
                    <RequiredMark />
                  </span>
                  <div className="mt-1 grid h-10 grid-cols-2 overflow-hidden rounded-lg border border-[#44444a] bg-[#202022]">
                    <button
                      type="button"
                      onClick={() => setGender("M")}
                      className={`cursor-pointer text-sm font-semibold ${
                        gender === "M"
                          ? "bg-[#9aa3ff] text-[#111113]"
                          : "text-[#d4d4d8]"
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("F")}
                      className={`cursor-pointer text-sm font-semibold ${
                        gender === "F"
                          ? "bg-[#9aa3ff] text-[#111113]"
                          : "text-[#d4d4d8]"
                      }`}
                    >
                      F
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="su-dob"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Date of Birth
                    <RequiredMark />
                  </label>
                  <input
                    id="su-dob"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] px-3.5 text-sm text-white outline-none focus:border-[#8b95f6]"
                  />
                </div>
              </div>
            </div>

            {/* Security */}
            <div>
              <h2 className="border-b border-[#3a3a3d] pb-2 text-base font-bold text-white">
                Security
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="su-password"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Password
                    <RequiredMark />
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="su-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={128}
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] pr-10 pl-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#a1a1aa]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="su-confirm"
                    className="block text-xs font-semibold text-[#e4e4e7]"
                  >
                    Confirm password
                    <RequiredMark />
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="su-confirm"
                      type={showConfirm ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={128}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#44444a] bg-[#202022] pr-10 pl-3.5 text-base text-white placeholder-[#71717a] outline-none focus:border-[#8b95f6] sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label="Toggle confirm password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#a1a1aa]"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Password Requirement Visual Cues */}
              <div className="mt-3 rounded-xl border border-[#3a3a3d] bg-[#202022] p-3">
                <p className="text-[11px] font-semibold text-[#d4d4d8]">
                  Password requirements:
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {passwordRules.map((rule) => (
                    <li
                      key={rule.label}
                      className={`flex items-center gap-1.5 text-[11px] ${
                        rule.met ? "text-[#34d399]" : "text-[#a1a1aa]"
                      }`}
                    >
                      {rule.met ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                      ) : (
                        <Circle className="h-3 w-3 shrink-0 text-[#71717a]" />
                      )}
                      {rule.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {error && <p className="text-xs text-[#f87171]">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full cursor-pointer rounded-xl bg-[#ffd000] text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1e1e20] px-4 py-12">
      <Suspense fallback={<AuthSkeleton />}>
        <AuthCardContent />
      </Suspense>
    </main>
  );
}
