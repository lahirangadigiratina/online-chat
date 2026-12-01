"use client";

import { OnlineCardPaymentForm } from "./OnlineCardPaymentForm";

function CardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="3"
        y="6"
        width="18"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

function WalletIcon({ label }: { label: string }) {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[11px] font-bold text-neutral-500">
      {label}
    </span>
  );
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
        selected
          ? "bg-[#F25010] text-white"
          : "border-2 border-neutral-300 bg-white"
      }`}
      aria-hidden
    >
      {selected ? (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 12.5 9.2 17 19 7"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}

function ComingSoonBadge() {
  return (
    <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500">
      Coming up soon
    </span>
  );
}

export type OnlinePaySubMethod = "card" | "google" | "apple";

export function OnlinePaymentSubOptions({
  selected,
  disabled,
  onSelectCard,
  compact,
}: {
  selected: OnlinePaySubMethod;
  disabled?: boolean;
  onSelectCard: () => void;
  compact?: boolean;
}) {
  const rowPad = compact ? "p-3" : "p-3.5";

  return (
    <div
      className={`flex flex-col gap-2 ${compact ? "mt-2" : "mt-2.5 border-t border-neutral-100 pt-2.5"}`}
      role="group"
      aria-label="Pay online options"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onSelectCard}
        className={`flex w-full items-center gap-3 rounded-xl border bg-white text-left transition disabled:opacity-50 ${rowPad} ${
          selected === "card"
            ? "border-2 border-[#F25010] bg-[#FFF5F0]"
            : "border-neutral-200"
        }`}
      >
        <span
          className={selected === "card" ? "text-[#F25010]" : "text-neutral-400"}
        >
          <CardIcon />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold text-[#0B1B32]">Card</span>
          <span className="mt-0.5 block text-xs text-neutral-500">
            Visa or Mastercard
          </span>
        </span>
        <RadioMark selected={selected === "card"} />
      </button>

      {selected === "card" ? <OnlineCardPaymentForm embedded /> : null}

      <div
        className={`flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 opacity-80 ${rowPad}`}
        aria-disabled
      >
        <WalletIcon label="G" />
        <span className="min-w-0 flex-1 text-[14px] font-bold text-neutral-500">
          Google Pay
        </span>
        <ComingSoonBadge />
      </div>

      <div
        className={`flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 opacity-80 ${rowPad}`}
        aria-disabled
      >
        <WalletIcon label="A" />
        <span className="min-w-0 flex-1 text-[14px] font-bold text-neutral-500">
          Apple Pay
        </span>
        <ComingSoonBadge />
      </div>
    </div>
  );
}
