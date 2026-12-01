"use client";

function CardBrands() {
  return (
    <span className="flex shrink-0 items-center gap-1" aria-hidden>
      <span className="rounded border border-neutral-200 bg-white px-1 py-0.5 text-[9px] font-bold text-[#1A1F71]">
        VISA
      </span>
      <span className="rounded border border-neutral-200 bg-white px-1 py-0.5 text-[9px] font-bold text-[#EB001B]">
        MC
      </span>
      <span className="rounded border border-neutral-200 bg-white px-1 py-0.5 text-[9px] font-bold text-[#006FCF]">
        AMEX
      </span>
    </span>
  );
}

function CvcHintIcon() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden>
      <rect
        x="1"
        y="1"
        width="26"
        height="18"
        rx="2"
        stroke="#9CA3AF"
        strokeWidth="1.2"
      />
      <rect x="4" y="4" width="20" height="4" fill="#E5E7EB" />
      <rect x="16" y="11" width="8" height="5" rx="1" fill="#F3F4F6" />
      <text x="18" y="15" fontSize="5" fill="#9CA3AF">
        123
      </text>
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="5"
        y="10"
        width="14"
        height="10"
        rx="2"
        stroke="#9CA3AF"
        strokeWidth="1.6"
      />
      <path
        d="M8 10V7a4 4 0 0 1 8 0v3"
        stroke="#9CA3AF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OnlineCardPaymentForm({ embedded }: { embedded?: boolean }) {
  return (
    <div
      className={
        embedded
          ? "mt-1 rounded-xl border border-neutral-200 bg-white p-3 shadow-sm"
          : "mt-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
      }
    >
      <p className="text-[11px] font-semibold tracking-[0.14em] text-neutral-400">
        PAYMENT
      </p>

      <div className="mt-4">
        <span className="mb-2 block text-[13px] font-semibold leading-[1.4] text-neutral-600">
          Card information
        </span>
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-2 border-b border-neutral-200 bg-white px-3">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              aria-label="Card number"
              className="h-11 min-w-0 flex-1 bg-transparent text-[14px] text-[#0A0A0A] outline-none placeholder:text-neutral-300"
            />
            <CardBrands />
          </div>
          <div className="flex bg-white">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              aria-label="Expiry date"
              className="h-11 min-w-0 flex-1 border-r border-neutral-200 bg-transparent px-3 text-[14px] text-[#0A0A0A] outline-none placeholder:text-neutral-300"
            />
            <span className="flex h-11 w-[45%] max-w-[140px] shrink-0 items-center gap-1.5 px-3">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="CVC"
                aria-label="CVC"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0A0A0A] outline-none placeholder:text-neutral-300"
              />
              <CvcHintIcon />
            </span>
          </div>
        </div>
      </div>

      <label className="mt-4 block">
        <span className="mb-2 block text-[13px] font-semibold leading-[1.4] text-neutral-600">
          Name on card
        </span>
        <input
          type="text"
          autoComplete="cc-name"
          aria-label="Name on card"
          className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-[14px] text-[#0A0A0A] outline-none placeholder:text-neutral-300 focus:border-[#0A0A0A] focus:bg-white focus:ring-2 focus:ring-[#0A0A0A]/20"
        />
      </label>

      <button
        type="button"
        className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#F25010] text-[15px] font-semibold text-white transition-colors hover:bg-[#D4450E] active:bg-[#B83B0C]"
      >
        Pay
      </button>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-neutral-500">
        <span className="mt-0.5 shrink-0">
          <LockIcon />
        </span>
        <span>
          Payments are securely processed by Airwallex.{" "}
          <a
            href="https://www.airwallex.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#F25010] underline underline-offset-2"
          >
            Airwallex Terms &amp; Policies.
          </a>
        </span>
      </p>
    </div>
  );
}