"use client";

import { useState } from "react";
import {
  OnlinePaymentSubOptions,
  type OnlinePaySubMethod,
} from "./OnlinePaymentMethods";

export type ManualPaymentChannel = "online" | "counter" | null;
export type ManualCounterTender = "cash" | "eftpos" | null;

function StoreIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10h16l-1.5-5H5.5L4 10zM6 10v8h12v-8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M10 18v-4h4v4" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

function OnlineIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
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

const COUNTER_OPTIONS: { id: ManualCounterTender; label: string; detail: string }[] =
  [
    { id: "cash", label: "Cash", detail: "Notes and coins at the counter" },
    { id: "eftpos", label: "EFTPOS", detail: "Tap or insert card on the terminal" },
  ];

export function ManualPaymentSection({
  channel,
  onChannelChange,
  counterTender,
  onCounterTenderChange,
}: {
  channel: ManualPaymentChannel;
  onChannelChange: (channel: ManualPaymentChannel) => void;
  counterTender: ManualCounterTender;
  onCounterTenderChange: (tender: ManualCounterTender) => void;
}) {
  const [onlineSub, setOnlineSub] = useState<OnlinePaySubMethod>("card");

  return (
    <div className="mt-6 space-y-3">
      <p className="text-[15px] font-bold text-[#0B1B32]">How is the customer paying?</p>

      <div
        className={`w-full rounded-2xl border transition ${
          channel === "online"
            ? "border-2 border-[#F25010] bg-[#FFF5F0]"
            : "border border-neutral-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onChannelChange("online");
            onCounterTenderChange(null);
          }}
          className="flex w-full items-center gap-3 p-4 text-left"
        >
          <span
            className={
              channel === "online" ? "text-[#F25010]" : "text-neutral-400"
            }
          >
            <OnlineIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-[#0B1B32]">
              Pay online
            </span>
            <span className="mt-0.5 block text-sm text-neutral-500">
              Card, Google Pay or Apple Pay on the customer&apos;s device
            </span>
          </span>
          <RadioMark selected={channel === "online"} />
        </button>
        {channel === "online" ? (
          <div className="px-4 pb-4">
            <OnlinePaymentSubOptions
              selected={onlineSub}
              onSelectCard={() => setOnlineSub("card")}
              compact
            />
          </div>
        ) : null}
      </div>

      <div
        className={`w-full rounded-2xl border transition ${
          channel === "counter"
            ? "border-2 border-[#F25010] bg-[#FFF5F0]"
            : "border border-neutral-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={() => onChannelChange("counter")}
          className="flex w-full items-center gap-3 p-4 text-left"
        >
          <span
            className={
              channel === "counter" ? "text-[#F25010]" : "text-neutral-400"
            }
          >
            <StoreIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-[#0B1B32]">
              Pay at counter
            </span>
            <span className="mt-0.5 block text-sm text-neutral-500">
              Cash or EFTPOS at the counter
            </span>
          </span>
          <RadioMark selected={channel === "counter"} />
        </button>
        {channel === "counter" ? (
          <div className="flex flex-col gap-2 border-t border-neutral-100 px-4 pb-4 pt-3">
            {COUNTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onCounterTenderChange(opt.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                  counterTender === opt.id
                    ? "border-2 border-[#F25010] bg-white"
                    : "border-neutral-200 bg-white"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-bold text-[#0B1B32]">
                    {opt.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-neutral-500">
                    {opt.detail}
                  </span>
                </span>
                <RadioMark selected={counterTender === opt.id} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}