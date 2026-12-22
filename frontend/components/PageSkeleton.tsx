"use client";

function Block({ className }: { className: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-[#2c2c30] ${className}`} />
  );
}

export function NavbarSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#343438] bg-[#202022]/95">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Block className="h-9 w-28" />
          <Block className="hidden h-5 w-14 sm:block" />
          <Block className="hidden h-5 w-14 sm:block" />
          <Block className="hidden h-5 w-16 sm:block" />
        </div>
        <Block className="hidden h-10 max-w-md flex-1 md:block" />
        <Block className="h-9 w-28 rounded-full" />
      </div>
    </header>
  );
}

export function StorefrontSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Block className="h-10 w-52" />
        <Block className="mt-2 h-5 w-80" />
        <Block className="mt-7 h-72 w-full rounded-2xl" />
        <Block className="mt-11 h-8 w-48" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2">
            <Block className="h-9 w-16 rounded-full" />
            <Block className="h-9 w-28 rounded-full" />
          </div>
          <div className="flex gap-3">
            <Block className="h-9 w-36" />
            <Block className="h-9 w-40" />
          </div>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Block key={i} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      </main>
    </div>
  );
}

export function GameDetailSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Block className="h-5 w-64" />
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_390px]">
          <div className="flex flex-col gap-6">
            <Block className="h-72 w-full rounded-2xl" />
            <Block className="h-44 w-full rounded-2xl" />
            <Block className="h-56 w-full rounded-2xl" />
          </div>
          <div className="flex flex-col gap-5">
            <Block className="h-60 w-full rounded-2xl" />
            <Block className="h-24 w-full rounded-2xl" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function PublisherSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Block className="h-5 w-48" />
        <Block className="mt-6 h-36 w-full rounded-2xl" />
        <Block className="mt-10 h-8 w-56" />
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Block key={i} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      </main>
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Block className="h-32 w-full rounded-2xl" />
        <div className="mt-8 flex gap-6 border-b border-[#343438] pb-3.5">
          <Block className="h-5 w-32" />
          <Block className="h-5 w-44" />
        </div>
        <div className="mt-7 rounded-2xl border border-[#3a3a3d] bg-[#262628] p-6">
          <Block className="h-6 w-32" />
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Block key={i} className="h-14 w-full" />
            ))}
          </div>
          <div className="mt-8 flex justify-end">
            <Block className="h-11 w-36" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function LibrarySkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Block className="h-10 w-60" />
        <Block className="mt-2 h-5 w-72" />
        <div className="mt-8 grid grid-cols-1 gap-7 lg:grid-cols-[370px_1fr]">
          <Block className="h-96 w-full rounded-2xl" />
          <div className="flex flex-col gap-6">
            <Block className="h-72 w-full rounded-2xl" />
            <Block className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function WishlistSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Block className="h-10 w-48" />
        <Block className="mt-2 h-5 w-72" />
        <div className="mt-7 flex flex-col gap-4">
          {[1, 2].map((i) => (
            <Block key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Block className="mt-10 h-24 w-full rounded-2xl" />
      </main>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <header className="border-b border-[#343438] bg-[#202022]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Block className="h-5 w-28" />
          <Block className="h-9 w-28" />
          <Block className="h-5 w-36" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Block className="h-10 w-64" />
        <Block className="mt-2 h-5 w-72" />
        <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-[1fr_1.35fr]">
          <Block className="h-80 w-full rounded-2xl" />
          <Block className="h-96 w-full rounded-2xl" />
        </div>
      </main>
    </div>
  );
}

export function VerifySkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#1e1e20]">
      <header className="border-b border-[#343438] bg-[#202022]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Block className="h-5 w-28" />
          <Block className="h-9 w-28" />
          <Block className="h-5 w-32" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Block className="h-10 w-72" />
        <Block className="mx-auto mt-12 h-80 max-w-[640px] rounded-2xl" />
      </main>
    </div>
  );
}

export function AuthSkeleton() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1e1e20] px-4 py-12">
      <div className="grid w-full max-w-[1040px] grid-cols-1 overflow-hidden rounded-2xl border border-[#3a3a3d] bg-[#262628] md:grid-cols-[1fr_1.4fr]">
        <Block className="h-80 w-full rounded-none md:h-[520px]" />
        <div className="p-8">
          <Block className="h-11 w-full" />
          <div className="mt-7 space-y-5">
            <Block className="h-14 w-full" />
            <Block className="h-14 w-full" />
            <Block className="h-12 w-full" />
          </div>
        </div>
      </div>
    </main>
  );
}
