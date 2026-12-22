"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SunibLogo } from "@/components/SunibLogo";
import { useStore } from "@/lib/store";

export default function VerifyPage() {
  const router = useRouter();
  const { user, verifyAccount } = useStore();
  const [digits, setDigits] = useState(["4", "8", "2", "9", "1", "5"]);
  const [secondsLeft, setSecondsLeft] = useState(282); // 04:42 matching Figma
  const [message, setMessage] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(
    2,
    "0"
  )}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const handleDigitChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (digits.some((d) => !d)) {
      setMessage("Please enter all 6 digits.");
      return;
    }
    verifyAccount();
    router.push("/account");
  };

  const handleResend = () => {
    setSecondsLeft(300);
    setMessage("A new 6-digit verification code has been requested.");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <header className="border-b border-[#343438] bg-[#202022]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href="/account"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white sm:gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Account</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <Link href="/" className="shrink-0">
            <SunibLogo className="h-8 w-auto sm:h-10" />
          </Link>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#d4d4d8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#34d399]" />
            <span className="hidden sm:inline">Account Security</span>
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-[#343438] pb-5 sm:pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Security &amp; Verification
          </h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa]">
            Protect your @{user.username} account and digital game licenses
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="mx-auto mt-8 max-w-[640px] rounded-2xl border border-[#3a3a3d] bg-[#262628] p-5 sm:mt-12 sm:p-8"
        >
          <div className="flex items-center gap-3.5 sm:gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2e3262] text-[#a5adff] sm:h-12 sm:w-12">
              <MailCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Verify Your Email
              </h2>
              <p className="break-words text-sm text-[#a1a1aa]">
                Enter the 6-digit code sent to{" "}
                <span className="font-semibold text-white">{user.email}</span>
              </p>
            </div>
          </div>

          <div className="mt-7">
            <p className="text-xs font-semibold text-[#d4d4d8]">
              6-Digit Verification Code
            </p>
            <div className="mt-2.5 grid grid-cols-6 gap-1.5 sm:gap-3">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  aria-label={`Verification digit ${index + 1}`}
                  className="h-12 w-full rounded-xl border border-[#44444a] bg-[#202022] text-center text-xl font-bold text-white outline-none focus:border-[#8b95f6] sm:h-14 sm:text-2xl"
                />
              ))}
            </div>
          </div>

          {message && (
            <p className="mt-4 text-xs text-[#34d399]">{message}</p>
          )}

          <button
            type="submit"
            className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffd000] text-sm font-bold text-[#111113] transition-colors hover:bg-[#f5c400]"
          >
            <ShieldCheck className="h-4 w-4" />
            Verify &amp; Continue
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#3a3a3d] pt-5 text-sm">
            <span className="text-[#a1a1aa]">
              Code expires in{" "}
              <span className="font-mono font-semibold text-[#e4e4e7]">
                {formattedTime}
              </span>
            </span>
            <button
              type="button"
              onClick={handleResend}
              className="cursor-pointer font-semibold text-[#9aa3ff] hover:text-[#c7d2fe]"
            >
              Resend Code
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
