"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChatLocationScreen } from "./ChatLocationScreen";
import { ChatReceiverConfirmScreen } from "./ChatReceiverConfirmScreen";
import {
  buildWelcomeReceiverThread,
  lookupSenderByMobile,
  type ChatMessage,
  WELCOME_DEMO_USER_MESSAGE,
  withParcelIntro,
} from "./chatThread";
import { ChatRouteScreen } from "./ChatRouteScreen";
import { VoiceTalkScreen, VOICE_DEMO_TRANSCRIPT } from "./VoiceTalkScreen";
import type { AiBookingDemo, AiBookingStarter } from "@/lib/ai-booking-recommendations";
import {
  ParcelIconBriefcase,
  ParcelIconCarryOn,
  ParcelIconSatchel,
  ParcelIconShoebox,
} from "@/lib/parcel-size-icons";
import { CollectStoreMap } from "./CollectStoreMap";
import {
  ManualPaymentSection,
  type ManualCounterTender,
  type ManualPaymentChannel,
} from "./ManualPaymentSection";

/** Placeholder — marketing to supply final QR / first-visit hook. */
const WELCOME_PARCEL_INTRO =
  "You're in the right place to send a parcel. Tell us what you're sending and we'll walk you through the rest.";

type AppScreen =
  | "welcome"
  | "voice"
  | "manual"
  | "manualSender"
  | "manualReceiver"
  | "manualContents"
  | "manualPrice"
  | "manualBooked"
  | "location"
  | "chat"
  | "receiver";

type ChatEntryPhase = "route" | "parcel";

function MicIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3z" />
      <path d="M19 11a7 7 0 0 1-14 0M12 18v3" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BookingPrimaryButton({
  label,
  onClick,
  disabled,
  busy = false,
  showArrow = true,
}: {
  label: string;
  onClick: () => void;
  /** Validation blocked: muted orange (`opacity-60`), not native `disabled`. */
  disabled?: boolean;
  /** Loading: native `disabled` + neutral gray fill. */
  busy?: boolean;
  showArrow?: boolean;
}) {
  const validationBlocked = Boolean(disabled) && !busy;

  return (
    <button
      type="button"
      onClick={() => {
        if (validationBlocked || busy) return;
        onClick();
      }}
      disabled={busy}
      aria-disabled={validationBlocked || busy ? true : undefined}
      className={`flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#F25010] px-6 text-sm font-semibold text-white transition-all hover:bg-[#D4450E] active:scale-[0.98] active:bg-[#B83B0C] sm:h-12 sm:px-8 sm:text-base ${
        validationBlocked ? "opacity-60" : ""
      } disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-400 disabled:opacity-100`}
    >
      {busy ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden
          className="animate-spin"
        >
          <path
            d="M12 3v3M12 18v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M3 12h3M18 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <>
          {label}
          {showArrow ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M5 12h14M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </>
      )}
    </button>
  );
}

const bookingSecondaryButtonClass =
  "flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-5 py-3 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-50";

const bookingSelectTriggerClass =
  "flex h-11 min-h-[44px] w-full items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-left text-[14px] font-medium text-[#0A0A0A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-neutral-300 focus:outline-none focus:border-[#0A0A0A] focus:ring-2 focus:ring-[#0A0A0A]/20 ring-offset-0";

const bookingFieldLabelClass =
  "mb-2 block text-[13px] font-semibold leading-[1.4] text-neutral-600";

const bookingInputClass =
  "h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-[14px] text-[#0A0A0A] placeholder:text-neutral-300 focus:outline-none focus:border-[#0A0A0A] focus:ring-2 focus:ring-[#0A0A0A]/20";

const addonIconShellClass =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#F25010] shadow-[0_1px_2px_rgba(15,23,42,0.06)]";

function addonCardSurfaceClass(selected: boolean) {
  return `flex items-center gap-3 rounded-xl border px-3.5 py-3.5 text-left transition-colors ${
    selected
      ? "border-2 border-[#F25010] bg-[#FFF5F0]"
      : "border border-neutral-200 bg-white"
  }`;
}

function AddonRadioMark({ selected }: { selected: boolean }) {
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

function BookingSecondaryButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className={bookingSecondaryButtonClass}>
      {label}
    </button>
  );
}

function DeliveryOptionSelectedCheck() {
  return (
    <span
      className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#F25010] text-white"
      aria-hidden
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 12.5 9.2 17 19 7"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function deliveryOptionCardClass(selected: boolean) {
  return `relative mt-3 w-full rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
    selected
      ? "border-2 border-[#F25010] bg-[#FFF5F0] shadow-sm"
      : "border border-neutral-200 bg-white"
  }`;
}

function DeliveryMethodIconCircle({
  selected,
  children,
}: {
  selected: boolean;
  children: ReactNode;
}) {
  const base =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white transition-colors duration-300 sm:h-[52px] sm:w-[52px] sm:rounded-2xl";
  const state = selected
    ? "text-[#F25010] shadow-sm ring-1 ring-inset ring-[#F25010]/30"
    : "text-[#0A0A0A] shadow-[0_1px_2px_rgba(10,10,10,0.06)]";
  return <span className={`${base} ${state}`}>{children}</span>;
}

function PromptIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7.2 17.8 5 20.2V7.2A2.2 2.2 0 0 1 7.2 5h9.6A2.2 2.2 0 0 1 19 7.2v6.2a2.2 2.2 0 0 1-2.2 2.2H7.2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9.2h7M8.5 12.2h4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function OptionCard({
  title,
  detail,
  icon,
  tone,
  recommended,
  comingSoon,
  onClick,
}: {
  title: string;
  detail: string;
  icon: ReactNode;
  tone: "voice" | "prompt" | "manual";
  recommended?: boolean;
  comingSoon?: boolean;
  onClick?: () => void;
}) {
  const toneClass = {
    voice: "bg-[#F25010] text-white",
    prompt: "bg-[#FDE8DC] text-[#0B1B32]",
    manual: "bg-[#0E1726] text-white",
  }[tone];
  const iconClass = {
    voice: "bg-white/20 text-white",
    prompt: "bg-primary/20 text-[#0B1B32]",
    manual: "bg-white/10 text-white",
  }[tone];
  const arrowClass = {
    voice: "bg-white text-[#0B1B32]",
    prompt: "bg-[#0B1B32] text-white",
    manual: "bg-white text-[#0B1B32]",
  }[tone];
  const detailClass = {
    voice: "text-white/90",
    prompt: "text-[#5C6570]",
    manual: "text-white/75",
  }[tone];
  const recommendedBadgeClass = {
    voice: "text-[#F25010]",
    prompt: "text-[#0B1B32]",
    manual: "text-[#F25010]",
  }[tone];

  if (comingSoon) {
    return (
      <div
        className="relative w-full cursor-not-allowed rounded-[1.75rem] border border-neutral-200 bg-neutral-100 px-5 pb-5 pt-5 text-left opacity-90"
        aria-disabled
      >
        <span className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
            {icon}
          </span>
          <span className="rounded-full bg-[#FFF5F0] px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-[#F25010] ring-1 ring-[#F25010]/25">
            COMING SOON
          </span>
        </span>
        <span className="mt-8 block pr-4">
          <span className="block text-[1.65rem] font-bold leading-none tracking-tight text-neutral-500">
            {title}
          </span>
          <span className="mt-2 block text-[15px] leading-snug text-neutral-500">
            {detail}
          </span>
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full rounded-[1.75rem] px-5 pb-5 pt-5 text-left transition active:scale-[0.99] ${toneClass}`}
    >
      <span className="flex items-start justify-between gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-full ${iconClass}`}
        >
          {icon}
        </span>
        {recommended ? (
          <span
            className={`rounded-full bg-white px-3 py-1 text-[11px] font-bold tracking-[0.08em] ${recommendedBadgeClass}`}
          >
            RECOMMENDED
          </span>
        ) : null}
      </span>
      <span className="mt-8 block pr-14">
        <span className="block text-[1.65rem] font-bold leading-none tracking-tight">
          {title}
        </span>
        <span className={`mt-2 block text-[15px] leading-snug ${detailClass}`}>
          {detail}
        </span>
      </span>
      <span
        className={`absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full ${arrowClass}`}
      >
        <ArrowIcon />
      </span>
    </button>
  );
}

function SendPlaneIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22 11 13 2 9 22 2z" />
    </svg>
  );
}

export type WelcomeScreenVariant = "default" | "legacy-form";

const MANUAL_FLOW_SCREENS: AppScreen[] = [
  "manual",
  "manualSender",
  "manualReceiver",
  "manualContents",
  "manualPrice",
  "manualBooked",
];

export function WelcomeScreen({
  variant = "default",
  exitHref,
  bookingBasePath = "/ai-booking",
  formHubOnly = false,
}: {
  variant?: WelcomeScreenVariant;
  /** Where “Back” goes from the first manual step (legacy form route). */
  exitHref?: string;
  /** Base path for AI chat booking (e.g. `/formunlock/ai-booking`). */
  bookingBasePath?: string;
  /** Hub shows only the manual form; chat and voice are “Coming soon”. */
  formHubOnly?: boolean;
} = {}) {
  const router = useRouter();
  const legacyFormOnly = variant === "legacy-form";
  const legacyExitHref = exitHref ?? (legacyFormOnly ? "/old" : "/");
  const [text, setText] = useState("");
  const [screen, setScreen] = useState<AppScreen>(
    legacyFormOnly ? "manual" : "welcome",
  );

  const exitWelcomeHub = () => {
    if (legacyFormOnly) router.push(legacyExitHref);
    else setScreen("welcome");
  };

  const resetManualBooking = useCallback((nextScreen: AppScreen = "manual") => {
    setManualSize(null);
    setManualPackaging(null);
    setManualAddressQuery("");
    setAddressMenuOpen(false);
    setManualSenderAddressQuery("");
    setSenderAddressMenuOpen(false);
    setSenderPhone("");
    setSenderEmail("");
    setSenderBusiness("");
    setSenderFirst("");
    setSenderLast("");
    setSenderAutofilled(false);
    setReceiverBusiness("");
    setReceiverFirst("");
    setReceiverLast("");
    setReceiverEmail("");
    setReceiverMobile("");
    setReceiverSkipNotify(false);
    setContentsCategory("");
    setContentsMenuOpen(false);
    setParcelValue("");
    setSignatureOn(false);
    setProtectionOn(false);
    setNoDangerousGoods(false);
    setProhibitedOpen(false);
    setProtectionConditionsOpen(false);
    setManualPaymentChannel(null);
    setManualCounterTender(null);
    setManualCouponEntry("");
    setManualAppliedCoupon(null);
    setTrackingCopied(false);
    setManualDelivery(null);
    setStorePickerOpen(false);
    setStoreQuery("");
    setStoreRadius(2);
    setCollectionStoreId(null);
    setScreen(nextScreen);
  }, []);

  const goHomeFromManualBooked = () => {
    resetManualBooking(legacyFormOnly ? "manual" : "welcome");
    if (legacyFormOnly) router.push(legacyExitHref);
  };

  useEffect(() => {
    if (!legacyFormOnly) return;
    if (!MANUAL_FLOW_SCREENS.includes(screen)) setScreen("manual");
  }, [legacyFormOnly, screen]);

  const prevScreenRef = useRef<AppScreen | null>(null);
  useEffect(() => {
    if (screen === "manualPrice" && prevScreenRef.current !== "manualPrice") {
      setManualPaymentChannel(null);
      setManualCounterTender(null);
      setManualCouponEntry("");
      setManualAppliedCoupon(null);
    }
    prevScreenRef.current = screen;
  }, [screen]);
  const [chatBackTarget, setChatBackTarget] = useState<"welcome" | "location">(
    "welcome",
  );
  const [chatEntryPhase, setChatEntryPhase] = useState<ChatEntryPhase>("route");
  const [chatMountKey, setChatMountKey] = useState(0);
  const [lastSentMessage, setLastSentMessage] = useState("");
  const [chatInitialThread, setChatInitialThread] = useState<ChatMessage[]>(
    [],
  );
  const [receiverSeed, setReceiverSeed] = useState<"compose" | "voice">(
    "compose",
  );
  const [manualSize, setManualSize] = useState<string | null>(null);
  const [manualPackaging, setManualPackaging] = useState<"yes" | "no" | null>(
    null,
  );
  const [manualSenderAddressQuery, setManualSenderAddressQuery] = useState("");
  const [senderAddressMenuOpen, setSenderAddressMenuOpen] = useState(false);
  const [manualAddressQuery, setManualAddressQuery] = useState("");
  const [addressMenuOpen, setAddressMenuOpen] = useState(false);
  const [senderPhone, setSenderPhone] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderBusiness, setSenderBusiness] = useState("");
  const [senderFirst, setSenderFirst] = useState("");
  const [senderLast, setSenderLast] = useState("");
  const [senderAutofilled, setSenderAutofilled] = useState(false);
  const [receiverBusiness, setReceiverBusiness] = useState("");
  const [receiverFirst, setReceiverFirst] = useState("");
  const [receiverLast, setReceiverLast] = useState("");
  const [receiverEmail, setReceiverEmail] = useState("");
  const [receiverMobile, setReceiverMobile] = useState("");
  const [receiverSkipNotify, setReceiverSkipNotify] = useState(false);
  const [contentsCategory, setContentsCategory] = useState("");
  const [contentsMenuOpen, setContentsMenuOpen] = useState(false);
  const [parcelValue, setParcelValue] = useState("");
  const [signatureOn, setSignatureOn] = useState(false);
  const [protectionOn, setProtectionOn] = useState(false);
  const [noDangerousGoods, setNoDangerousGoods] = useState(false);
  const [prohibitedOpen, setProhibitedOpen] = useState(false);
  const [protectionConditionsOpen, setProtectionConditionsOpen] = useState(false);
  const [manualPaymentChannel, setManualPaymentChannel] =
    useState<ManualPaymentChannel>(null);
  const [manualCounterTender, setManualCounterTender] =
    useState<ManualCounterTender>(null);
  const [manualCouponEntry, setManualCouponEntry] = useState("");
  const [manualAppliedCoupon, setManualAppliedCoupon] = useState<string | null>(
    null,
  );
  const [trackingCopied, setTrackingCopied] = useState(false);
  const [manualDelivery, setManualDelivery] = useState<
    "door" | "parcelpoint" | null
  >(null);
  const [storePickerOpen, setStorePickerOpen] = useState(false);
  const [storeQuery, setStoreQuery] = useState("");
  const [storeRadius, setStoreRadius] = useState(2);
  const [collectionStoreId, setCollectionStoreId] = useState<string | null>(null);
  const openAiBooking = (opts?: {
    demo?: AiBookingDemo | null;
    starter?: AiBookingStarter;
  }) => {
    if (formHubOnly) return;
    const params = new URLSearchParams();
    if (opts?.demo) params.set("demo", opts.demo);
    if (opts?.starter) params.set("starter", opts.starter);
    const query = params.toString();
    router.push(query ? `${bookingBasePath}?${query}` : bookingBasePath);
  };

  const openChat = (
    phase: ChatEntryPhase,
    initialThread: ChatMessage[] = [],
  ) => {
    setChatEntryPhase(phase);
    setChatInitialThread(initialThread);
    setChatMountKey((k) => k + 1);
    setScreen("chat");
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLastSentMessage(trimmed);
    setReceiverSeed("compose");
    setText("");
    setScreen("receiver");
  };

  useEffect(() => {
    if (!formHubOnly) return;
    if (screen === "voice" || screen === "chat" || screen === "location" || screen === "receiver") {
      setScreen("welcome");
    }
  }, [formHubOnly, screen]);

  if (screen === "voice") {
    return (
      <VoiceTalkScreen
        onClose={() => setScreen("welcome")}
        onOpenChat={() => {
          setChatBackTarget("welcome");
          openChat("route");
        }}
        onStop={() => {
          const params = new URLSearchParams();
          params.set("message", VOICE_DEMO_TRANSCRIPT);
          router.push(`${bookingBasePath}?${params.toString()}`);
        }}
      />
    );
  }

  if (screen === "location") {
    return (
      <ChatLocationScreen
        onBack={() => setScreen("welcome")}
        onContinue={() => {
          setChatBackTarget("location");
          openChat("route");
        }}
      />
    );
  }

  if (screen === "receiver") {
    const fromVoice = receiverSeed === "voice";
    return (
      <ChatReceiverConfirmScreen
        entry="welcome"
        userMessage={fromVoice ? undefined : lastSentMessage}
        confirmedDetailsMessage={
          fromVoice ? WELCOME_DEMO_USER_MESSAGE : undefined
        }
        priorThread={
          !fromVoice && lastSentMessage.trim()
            ? [
                {
                  id: "welcome-user",
                  role: "user",
                  content: lastSentMessage.trim(),
                },
              ]
            : []
        }
        onBack={() => setScreen(fromVoice ? "voice" : "welcome")}
        onLooksRight={(receiverDetailsMessage) => {
          setChatBackTarget("welcome");
          openChat(
            "parcel",
            withParcelIntro(
              buildWelcomeReceiverThread(
                lastSentMessage,
                receiverDetailsMessage,
              ),
            ),
          );
        }}
      />
    );
  }

  if (screen === "chat") {
    return (
      <ChatRouteScreen
        key={chatMountKey}
        initialPhase={chatEntryPhase}
        initialThread={chatInitialThread}
        onBack={() => setScreen(chatBackTarget)}
        onFinished={() => setScreen("welcome")}
      />
    );
  }

  if (screen === "manual") {
    const senderAddressQuery = manualSenderAddressQuery.trim().toLowerCase();
    const senderAddressMatches = senderAddressQuery
      ? MANUAL_ADDRESSES.filter((address) =>
          address.toLowerCase().includes(senderAddressQuery),
        )
      : [];
    const addressQuery = manualAddressQuery.trim().toLowerCase();
    const addressMatches = addressQuery
      ? MANUAL_ADDRESSES.filter((address) =>
          address.toLowerCase().includes(addressQuery),
        )
      : [];
    const collectionStore =
      COLLECT_STORES.find((store) => store.id === collectionStoreId) ?? null;

    return (
      <div
        className={`relative flex h-full min-h-0 flex-col bg-white ${
          storePickerOpen ? "overflow-hidden" : ""
        }`}
      >
        <div
          className={`min-h-0 flex-1 px-4 pb-4 pt-5 sm:px-5 ${
            storePickerOpen ? "overflow-hidden" : "overflow-y-auto"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1B32] text-[13px] font-bold text-white">
              1
            </span>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B1B32]">
              Parcel Details
            </h1>
          </div>
          <p className="mt-2 text-[14px] leading-snug text-neutral-500">
            Size, packaging, receiver address, and door delivery.
          </p>

          <p className="mb-2.5 mt-5 text-[15px] font-bold text-[#0B1B32]">
            Size <span className="text-[#F25010]">*</span>
          </p>
          <div className="grid grid-cols-4 gap-2.5">
            {MANUAL_SIZES.map((size) => {
              const selected = manualSize === size.id;
              return (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => {
                    setManualSize(size.id);
                    if (size.id === "carryon") setManualPackaging(null);
                  }}
                  className={`relative flex min-h-[8.75rem] flex-col items-center rounded-3xl border px-2 pb-4 pt-4 text-center transition active:scale-[0.99] ${
                    selected
                      ? "border-2 border-[#F25010] bg-[#FFF5F0] shadow-sm"
                      : "border border-neutral-200 bg-white"
                  }`}
                >
                  {selected ? (
                    <span className="absolute right-2 top-2 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F25010] text-white">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path
                          d="M5 12.5 9.2 17 19 7"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  ) : null}
                  <span
                    className={`${
                      selected
                        ? MANUAL_SIZE_ICON_SHELL_SELECTED
                        : MANUAL_SIZE_ICON_SHELL_IDLE
                    } text-[#F25010]`}
                  >
                    <SizeGlyph kind={size.icon} />
                  </span>
                  <span className="mt-3 text-[14px] font-bold leading-tight text-[#0A0A0A]">
                    {size.label}
                  </span>
                  <span className="mt-1 text-[11px] leading-snug text-neutral-500">
                    {size.dims}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-snug text-neutral-500">
                    Up to{" "}
                    <span className="font-bold text-[#0A0A0A]">{size.weight}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {manualSize === "carryon" ? null : (
            <>
              <p className="mb-2.5 mt-5 text-[15px] font-bold leading-snug text-[#0B1B32]">
                Does the customer need packaging?{" "}
                <span className="text-[#F25010]">*</span>{" "}
                <span className="font-medium text-neutral-500">(Adds $2.00)</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(["yes", "no"] as const).map((choice) => {
                  const selected = manualPackaging === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setManualPackaging(choice)}
                      className={
                        selected
                          ? "relative flex items-center justify-center rounded-xl border-2 border-[#F25010] bg-[#FFF5F0] px-5 py-3 text-sm font-medium text-[#0B1B32] transition-colors active:scale-[0.99]"
                          : bookingSecondaryButtonClass
                      }
                    >
                      {selected ? <DeliveryOptionSelectedCheck /> : null}
                      {choice === "yes" ? "Yes" : "No"}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <p className="mb-2.5 mt-5 text-[15px] font-bold text-[#0B1B32]">
            Sender Address
          </p>
          <div className="relative">
            <label className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-3">
              <SearchIcon />
              <input
                type="text"
                value={manualSenderAddressQuery}
                onChange={(event) => {
                  setManualSenderAddressQuery(event.target.value);
                  setSenderAddressMenuOpen(
                    event.target.value.trim().length > 0,
                  );
                }}
                placeholder="Search address"
                aria-label="Search sender address"
                aria-expanded={senderAddressMenuOpen}
                aria-autocomplete="list"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-[#0B1B32] outline-none placeholder:text-neutral-400"
              />
            </label>
            {senderAddressMenuOpen ? (
              <div
                role="listbox"
                aria-label="Matching sender addresses"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-10 max-h-52 overflow-y-auto rounded-xl border border-neutral-200 bg-white py-1 shadow-lg"
              >
                {senderAddressMatches.length > 0 ? (
                  senderAddressMatches.map((address) => (
                    <button
                      key={`sender-${address}`}
                      type="button"
                      role="option"
                      onClick={() => {
                        setManualSenderAddressQuery(address);
                        setSenderAddressMenuOpen(false);
                      }}
                      className="block w-full px-3.5 py-2.5 text-left text-[15px] leading-snug text-[#0B1B32] hover:bg-[#F7F8FA]"
                    >
                      {address}
                    </button>
                  ))
                ) : (
                  <p className="px-3.5 py-2.5 text-[14px] text-neutral-500">
                    No matching addresses
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <p className="mb-2.5 mt-5 text-[15px] font-bold text-[#0B1B32]">
            Receiver Address
          </p>
          <div className="relative">
            <label className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-3">
              <SearchIcon />
              <input
                type="text"
                value={manualAddressQuery}
                onChange={(event) => {
                  setManualAddressQuery(event.target.value);
                  setAddressMenuOpen(event.target.value.trim().length > 0);
                }}
                placeholder="Search address"
                aria-label="Search receiver address"
                aria-expanded={addressMenuOpen}
                aria-autocomplete="list"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-[#0B1B32] outline-none placeholder:text-neutral-400"
              />
            </label>
            {addressMenuOpen ? (
              <div
                role="listbox"
                aria-label="Matching addresses"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-10 max-h-52 overflow-y-auto rounded-xl border border-neutral-200 bg-white py-1 shadow-lg"
              >
                {addressMatches.length > 0 ? (
                  addressMatches.map((address) => (
                    <button
                      key={address}
                      type="button"
                      role="option"
                      onClick={() => {
                        setManualAddressQuery(address);
                        setAddressMenuOpen(false);
                      }}
                      className="block w-full px-3.5 py-2.5 text-left text-[15px] leading-snug text-[#0B1B32] hover:bg-[#F7F8FA]"
                    >
                      {address}
                    </button>
                  ))
                ) : (
                  <p className="px-3.5 py-2.5 text-[14px] text-neutral-500">
                    No matching addresses
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {(() => {
            const doorSelected = manualDelivery === "door";
            return (
              <button
                type="button"
                onClick={() => setManualDelivery("door")}
                className={deliveryOptionCardClass(doorSelected)}
              >
                {doorSelected ? <DeliveryOptionSelectedCheck /> : null}
                <div className="flex items-start gap-3">
                  <DeliveryMethodIconCircle selected={doorSelected}>
                    <span
                      className="text-[22px] leading-none sm:text-[26px]"
                      aria-hidden
                    >
                      🏠
                    </span>
                  </DeliveryMethodIconCircle>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-[#0B1B32]">
                      Deliver to Door
                    </span>
                    <span className="mt-0.5 block text-[13px] text-neutral-500">
                      Bondi Junction 2022
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[15px] font-bold text-[#0B1B32] ${
                      doorSelected ? "pr-7" : ""
                    }`}
                  >
                    $11.50
                  </span>
                </div>
                <span
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                    doorSelected
                      ? "border border-neutral-200 bg-white text-[#3F4A5A]"
                      : "bg-[#F3F4F6] text-neutral-600"
                  }`}
                >
                  <span className="text-[13px] leading-none" aria-hidden>
                    🏠
                  </span>
                  Straight to door - ATL delivery
                </span>
                <div className="mt-3 flex items-start justify-between gap-4 text-[13px] leading-snug text-neutral-500">
                  <span className="min-w-0 max-w-[52%] text-left">
                    25 Spring St, Bondi Junction NSW 2022
                  </span>
                  <span className="min-w-0 max-w-[48%] shrink-0 text-right">
                    Delivered within{" "}
                    <span className="font-bold text-[#0A0A0A]">3 business days</span>{" "}
                    after drop off
                  </span>
                </div>
              </button>
            );
          })()}

          {(() => {
            const parcelSelected = manualDelivery === "parcelpoint";
            return (
              <button
                type="button"
                onClick={() => {
                  setManualDelivery("parcelpoint");
                  setStorePickerOpen(true);
                }}
                className={deliveryOptionCardClass(parcelSelected)}
              >
                {parcelSelected ? <DeliveryOptionSelectedCheck /> : null}
                <div className="flex items-start gap-3">
                  <DeliveryMethodIconCircle selected={parcelSelected}>
                    <span
                      className="text-[22px] leading-none sm:text-[26px]"
                      aria-hidden
                    >
                      📍
                    </span>
                  </DeliveryMethodIconCircle>
                  <span className="min-w-0 flex-1 pt-0.5">
                    <span className="block text-[15px] font-bold text-[#0B1B32]">
                      Collect from PARCELPOINT
                    </span>
                    <span className="mt-0.5 block text-[13px] text-neutral-500">
                      They collect when they&apos;re ready
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[15px] font-bold text-[#0B1B32] ${
                      parcelSelected ? "pr-7" : ""
                    }`}
                  >
                    $9.95
                  </span>
                </div>
                {collectionStore ? (
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FDE8DC] px-2.5 py-1 text-[12px] font-medium text-[#0B1B32]">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="#F25010"
                      aria-hidden
                    >
                      <path d="M12 2.2a6.2 6.2 0 0 0-6.2 6.2c0 4.6 6.2 12.4 6.2 12.4s6.2-7.8 6.2-12.4A6.2 6.2 0 0 0 12 2.2Zm0 8.3a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2Z" />
                    </svg>
                    {collectionStore.name} · {storeSuburb(collectionStore.address)}
                  </span>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Often lower cost", "Hours that suit them"].map((label) => (
                    <span
                      key={label}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                        parcelSelected
                          ? "border border-neutral-200 bg-white text-[#3F4A5A]"
                          : "bg-[#F3F4F6] text-neutral-600"
                      }`}
                    >
                      {label === "Often lower cost" ? (
                        <span aria-hidden>💰</span>
                      ) : null}
                      {label === "Hours that suit them" ? (
                        <span aria-hidden>⏰</span>
                      ) : null}
                      {label}
                    </span>
                  ))}
                </div>
                {collectionStore ? (
                  <>
                    <div className="mt-3 flex items-start justify-between gap-3 text-[13px] leading-snug text-neutral-600">
                      <span>{collectionStore.address}</span>
                      <span className="shrink-0 text-right text-[#0B1B32]">
                        Delivered by <span className="font-bold">Thu, 19 Nov</span>
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-neutral-600">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="8"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <path
                          d="M12 8v4.2l2.6 1.6"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                      {storeHoursLabel(collectionStore.hours)}
                      <span className="font-semibold text-[#16A34A]">
                        Open now
                      </span>
                    </p>
                  </>
                ) : null}
              </button>
            );
          })()}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <BookingSecondaryButton label="Back" onClick={exitWelcomeHub} />
          <BookingPrimaryButton
            label="Next"
            onClick={() => setScreen("manualSender")}
          />
        </footer>
        {storePickerOpen ? (
          <CollectStorePicker
            query={storeQuery}
            onQueryChange={setStoreQuery}
            radius={storeRadius}
            onRadiusChange={setStoreRadius}
            initialStoreId={collectionStoreId}
            onConfirm={(id) => {
              setCollectionStoreId(id);
              setStorePickerOpen(false);
            }}
            onClose={() => setStorePickerOpen(false)}
          />
        ) : null}
      </div>
    );
  }

  if (screen === "manualSender") {
    const updateSenderPhone = (value: string) => {
      const rest = mobileRestDigits(value);
      setSenderPhone(formatAuMobileLocalDisplay(rest));
      const normalized = `04${rest}`;
      const known = lookupSenderByMobile(normalized);
      if (known) {
        setSenderEmail(known.email);
        setSenderFirst(known.firstName);
        setSenderLast(known.lastName);
        setSenderAutofilled(true);
        return;
      }
      if (senderAutofilled) {
        setSenderEmail("");
        setSenderFirst("");
        setSenderLast("");
        setSenderAutofilled(false);
      }
    };

    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1B32] text-[13px] font-bold text-white">
              2
            </span>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B1B32]">
              Sender Details
            </h1>
          </div>
          <p className="mt-2 border-b border-neutral-200 pb-4 text-[14px] leading-snug text-neutral-500">
            Enter the sender&apos;s details. If we recognize their mobile, we&apos;ll
            fill in matching fields.
          </p>

          <div className="mt-5 space-y-4">
            <ManualInput
              label="Business Name (optional)"
              value={senderBusiness}
              onChange={setSenderBusiness}
              placeholder="Hubbed"
            />
            <ManualInput
              label="First Name"
              required
              value={senderFirst}
              onChange={setSenderFirst}
              placeholder="Jane"
            />
            <ManualInput
              label="Last Name"
              required
              value={senderLast}
              onChange={setSenderLast}
              placeholder="Smith"
            />
            <ManualInput
              label="Email"
              required
              value={senderEmail}
              onChange={setSenderEmail}
              placeholder="jane@example.com"
            />
            <ManualAuMobileField
              value={senderPhone}
              onChange={updateSenderPhone}
            />
          </div>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <BookingSecondaryButton
            label="Back"
            onClick={() => setScreen("manual")}
          />
          <BookingPrimaryButton
            label="Next"
            onClick={() => setScreen("manualReceiver")}
          />
        </footer>
      </div>
    );
  }

  if (screen === "manualReceiver") {
    const updateReceiverMobile = (value: string) => {
      const rest = mobileRestDigits(value);
      setReceiverMobile(formatAuMobileLocalDisplay(rest));
    };

    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1B32] text-[13px] font-bold text-white">
              3
            </span>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B1B32]">
              Receiver Details
            </h1>
          </div>
          <p className="mt-2 border-b border-neutral-200 pb-4 text-[14px] leading-snug text-neutral-500">
            Enter who&apos;s receiving the parcel and their contact details.
          </p>

          <div className="mt-5 space-y-4">
            <ManualInput
              label="Business Name (optional)"
              value={receiverBusiness}
              onChange={setReceiverBusiness}
              placeholder="Jane's Bookstore"
            />
            <ManualInput
              label="First Name"
              required
              value={receiverFirst}
              onChange={setReceiverFirst}
              placeholder="Jane"
            />
            <ManualInput
              label="Last Name"
              required
              value={receiverLast}
              onChange={setReceiverLast}
              placeholder="Smith"
            />
            <ManualInput
              label="Email"
              required
              value={receiverEmail}
              onChange={setReceiverEmail}
              placeholder="jane@ex.com"
            />
            <ManualAuMobileField
              value={receiverMobile}
              onChange={updateReceiverMobile}
            />
            <label className="flex items-center gap-2.5 text-[14px] text-neutral-600">
              <input
                type="checkbox"
                checked={receiverSkipNotify}
                onChange={(event) => setReceiverSkipNotify(event.target.checked)}
                className="checkbox-orange h-4 w-4 rounded border-neutral-300"
              />
              Don&apos;t notify the receiver (sender&apos;s choice)
            </label>
          </div>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <BookingSecondaryButton
            label="Back"
            onClick={() => setScreen("manualSender")}
          />
          <BookingPrimaryButton
            label="Next"
            onClick={() => setScreen("manualContents")}
          />
        </footer>
      </div>
    );
  }

  if (screen === "manualContents") {
    const addonsEnabled = Number(parcelValue) > 0;
    const selectedCategory = contentsCategory
      ? CONTENTS_CATEGORIES.find((category) => category.id === contentsCategory)
      : undefined;

    const updateParcelValue = (value: string) => {
      const cleaned = value.replace(/[^\d.]/g, "");
      const [whole, ...rest] = cleaned.split(".");
      const next =
        rest.length > 0 ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
      setParcelValue(next);
      const amount = Number(next);
      if (!(amount > 0)) {
        setSignatureOn(false);
        setProtectionOn(false);
      } else if (amount <= 100) {
        setProtectionOn(false);
      }
    };

    return (
      <div className="relative flex h-full min-h-0 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B1B32] text-[13px] font-bold text-white">
              4
            </span>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B1B32]">
              Contents &amp; Add-ons
            </h1>
          </div>
          <p className="mt-2 border-b border-neutral-200 pb-4 text-[14px] leading-snug text-neutral-500">
            Describe what is inside the parcel and its value, offer optional
            add-ons, and confirm dangerous goods rules.
          </p>

          <div className="mt-5 space-y-5">
            <div className="block">
              <span className={bookingFieldLabelClass}>What&apos;s Inside?</span>
              <div className="relative">
                {contentsMenuOpen ? (
                  <button
                    type="button"
                    aria-label="Close contents list"
                    onClick={() => setContentsMenuOpen(false)}
                    className="fixed inset-0 z-10 cursor-default"
                  />
                ) : null}
                <button
                  type="button"
                  role="combobox"
                  aria-label="Parcel contents type"
                  aria-expanded={contentsMenuOpen}
                  aria-autocomplete="none"
                  onClick={() => setContentsMenuOpen((open) => !open)}
                  className={`relative z-20 ${bookingSelectTriggerClass} ${
                    contentsMenuOpen
                      ? "border-[#0A0A0A] ring-2 ring-[#0A0A0A]/20"
                      : ""
                  }`}
                >
                  <span
                    className="line-clamp-1 min-w-0 flex-1 pr-2 text-[#0A0A0A]"
                  >
                    {selectedCategory?.label ?? "Select contents type..."}
                  </span>
                  <span
                    className={`ml-3 shrink-0 text-neutral-600 opacity-90 transition-transform duration-200 ${
                      contentsMenuOpen ? "rotate-180" : ""
                    }`}
                  >
                    <ChevronDownIcon size={20} />
                  </span>
                </button>
                {contentsMenuOpen ? (
                  <div
                    role="listbox"
                    aria-label="Parcel contents type"
                    className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 max-h-64 min-w-full overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
                  >
                    {CONTENTS_CATEGORIES.map((category) => {
                      const selected = category.id === contentsCategory;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setContentsCategory(category.id);
                            setContentsMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] font-medium text-[#0A0A0A] ${
                            selected ? "bg-[#F7F8FA]" : "hover:bg-[#F7F8FA]"
                          }`}
                        >
                          <span className="flex w-5 shrink-0 items-center justify-center">
                            {category.icon}
                          </span>
                          <span className="min-w-0 flex-1">{category.label}</span>
                          {selected ? <CheckIcon /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>

            <ManualParcelValueField
              value={parcelValue}
              onChange={updateParcelValue}
            />

            <div className="space-y-3">
              {addonsEnabled ? (
                <SignatureCard
                  selected={signatureOn}
                  onToggle={() => setSignatureOn((on) => !on)}
                />
              ) : (
                <AddonCard
                  title="Signature on Delivery"
                  price="$3.50"
                  icon={<PenIcon />}
                  enabled={false}
                  selected={false}
                  onClick={() => {}}
                />
              )}
              {addonsEnabled && Number(parcelValue) <= 100 ? (
                <IncludedProtectionCard
                  value={parcelValue}
                  onConditions={() => setProtectionConditionsOpen(true)}
                />
              ) : addonsEnabled ? (
                <PaidProtectionCard
                  value={parcelValue}
                  selected={protectionOn}
                  onToggle={() => setProtectionOn((on) => !on)}
                  onConditions={() => setProtectionConditionsOpen(true)}
                />
              ) : (
                <AddonCard
                  title="Parcel Protection"
                  price="$4.95"
                  icon={<ShieldIcon />}
                  enabled={false}
                  selected={false}
                  onClick={() => {}}
                />
              )}
            </div>

            <div className="rounded-xl border border-neutral-200 px-3.5 py-3.5">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={noDangerousGoods}
                  onChange={(event) => setNoDangerousGoods(event.target.checked)}
                  className="checkbox-orange mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300"
                />
                <span className="text-[15px] font-bold leading-snug text-[#0B1B32]">
                  The sender confirms this parcel contains no dangerous or
                  prohibited goods <span className="text-[#F25010]">*</span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => setProhibitedOpen(true)}
                className="mt-2 pl-7 text-left text-[13px] font-semibold text-[#F25010] underline underline-offset-2 hover:text-[#D9440E]"
              >
                See What Cannot Be Sent
              </button>
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <BookingSecondaryButton
            label="Back"
            onClick={() => setScreen("manualReceiver")}
          />
          <BookingPrimaryButton
            label="Next"
            onClick={() => setScreen("manualPrice")}
          />
        </footer>
        {prohibitedOpen ? (
          <ProhibitedGoodsDialog onClose={() => setProhibitedOpen(false)} />
        ) : null}
        {protectionConditionsOpen ? (
          <ProtectionConditionsDialog
            onClose={() => setProtectionConditionsOpen(false)}
          />
        ) : null}
      </div>
    );
  }

  if (screen === "manualPrice") {
    const {
      deliveryAmount,
      signatureAmount,
      packagingAmount,
      protectionAmount,
      gstAmount,
      totalAmount,
      subtotalAmount,
    } = computeManualPriceParts({
      manualDelivery,
      signatureOn,
      protectionOn,
      parcelValue,
      manualPackaging,
      manualSize,
      appliedCoupon: manualAppliedCoupon,
    });

    const applyManualCoupon = () => {
      const code = manualCouponEntry.trim().toUpperCase();
      if (code === "FULL100") {
        setManualAppliedCoupon(code);
        setManualCouponEntry(code);
      } else {
        setManualAppliedCoupon(null);
      }
    };

    const removeManualCoupon = () => {
      setManualAppliedCoupon(null);
      setManualCouponEntry("");
    };

    const gstLineAmount =
      Math.round(subtotalAmount * MANUAL_GST_RATE * 100) / 100;
    const breakdownSubtotal =
      Math.round((subtotalAmount + gstLineAmount) * 100) / 100;
    const couponApplied = Boolean(manualAppliedCoupon);
    const couponDiscountTotal = couponApplied ? breakdownSubtotal : 0;
    const totalLabel = formatManualMoney(totalAmount);
    const manualPaymentReady =
      manualPaymentChannel === "online" ||
      (manualPaymentChannel === "counter" && manualCounterTender !== null);

    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#0B1B32] text-[#0B1B32]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M5 12.5 9.2 17 19 7"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B1B32]">
              Price Breakdown
            </h1>
          </div>

          <div className="mt-6 space-y-3.5">
            {couponApplied && manualAppliedCoupon ? (
              <ManualCouponAppliedBanner
                code={manualAppliedCoupon}
                onRemove={removeManualCoupon}
              />
            ) : (
              <ManualCouponCodeSection
                value={manualCouponEntry}
                onChange={setManualCouponEntry}
                onApply={applyManualCoupon}
              />
            )}
            <PriceLine label="Delivery" amount={formatManualMoney(deliveryAmount)} />
            {packagingAmount > 0 ? (
              <PriceLine
                label="Store packaging"
                amount={formatManualMoney(packagingAmount)}
              />
            ) : null}
            <PriceLine
              label="Signature on Delivery"
              amount={formatManualMoney(signatureAmount)}
            />
            <PriceLine
              label="Parcel Protection"
              amount={formatManualMoney(protectionAmount)}
            />
            <PriceLine label="GST" amount={formatManualMoney(gstLineAmount)} />
            <div className="space-y-3.5 border-t border-neutral-200 pt-3.5">
              <PriceLine
                label="Subtotal"
                amount={formatManualMoney(breakdownSubtotal)}
                strong
              />
              {couponApplied && manualAppliedCoupon ? (
                <PriceLine
                  label={`Coupon Applied (${manualAppliedCoupon})`}
                  amount={`-${formatManualMoney(couponDiscountTotal)}`}
                  amountTone="savings"
                />
              ) : null}
            </div>
            <div className="border-t border-neutral-200 pt-3.5">
              <PriceLine
                label="Total (incl GST)"
                amount={totalLabel}
                strong
                amountStrong
              />
            </div>
          </div>

          <ManualPaymentSection
            channel={manualPaymentChannel}
            onChannelChange={setManualPaymentChannel}
            counterTender={manualCounterTender}
            onCounterTenderChange={setManualCounterTender}
          />
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-5">
          <BookingSecondaryButton
            label="Back"
            onClick={() => setScreen("manualContents")}
          />
          <BookingPrimaryButton
            label="Complete"
            showArrow={false}
            disabled={!manualPaymentReady}
            onClick={() => setScreen("manualBooked")}
          />
        </footer>
      </div>
    );
  }

  if (screen === "manualBooked") {
    const { totalAmount } = computeManualPriceParts({
      manualDelivery,
      signatureOn,
      protectionOn,
      parcelValue,
      manualPackaging,
      manualSize,
      appliedCoupon: manualAppliedCoupon,
    });
    const totalLabel = formatManualMoney(totalAmount);
    const collectionPoint =
      COLLECT_STORES.find((store) => store.id === collectionStoreId) ?? null;
    const dropoff =
      manualDelivery === "parcelpoint"
        ? collectionPoint
          ? `${storeSuburb(collectionPoint.address)} — ${collectionPoint.address.split(",")[0]}`
          : "Bondi Junction — 30 Oxford St"
        : "Bondi Junction — 25 Spring St";
    const bookedSize = MANUAL_SIZES.find((size) => size.id === manualSize);
    const sizeLine = bookedSize
      ? `${bookedSize.label} · ${bookedSize.limit.replace("Up to ", "")}`
      : null;

    const copyTracking = async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(MANUAL_TRACKING);
        copied = true;
      } catch {
        const field = document.createElement("textarea");
        field.value = MANUAL_TRACKING;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.left = "-9999px";
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand("copy");
        field.remove();
      }
      if (!copied) return;
      setTrackingCopied(true);
      window.setTimeout(() => setTrackingCopied(false), 1500);
    };

    return (
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-10 text-center sm:px-5">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E] text-white">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 12.5 10 16.5 18 8"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <h1 className="mt-4 text-[26px] font-bold tracking-tight text-[#0B1B32]">
            All Booked!
          </h1>
          <p className="mt-2 text-[14px] text-neutral-500">
            {manualPaymentChannel === "online"
              ? "Paid online — shipment is booked"
              : manualCounterTender === "eftpos"
                ? "EFTPOS payment received — shipment is booked"
                : manualCounterTender === "cash"
                  ? "Cash payment received — shipment is booked"
                  : "Payment received — shipment is booked"}
          </p>
          <p className="mt-1 text-[14px] text-neutral-500">
            Digital Receipt has been sent to the Customer
          </p>
          <p className="mt-4 text-[16px] font-bold text-[#0B1B32]">
            1 shipment confirmed · {totalLabel}
          </p>

          <div className="mt-4 rounded-xl border border-neutral-200 text-left">
            <div className="flex items-center gap-3 px-3.5 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF5F0] text-[#F25010]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path
                    d="M4.5 8.5 12 5l7.5 3.5L12 12 4.5 8.5Zm0 0V16L12 19.5 19.5 16V8.5M12 12v7.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-[#0B1B32]">
                  {dropoff}
                </span>
                {sizeLine ? (
                  <span className="mt-0.5 block text-[13px] text-neutral-500">
                    {sizeLine}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-[15px] font-bold text-[#0B1B32]">
                {totalLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 px-3.5 py-3 text-[14px]">
              <span className="text-neutral-500">Booking Ref</span>
              <span className="font-semibold text-[#0B1B32]">{MANUAL_BOOKING_REF}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 px-3.5 py-3 text-[14px]">
              <span className="text-neutral-500">Tracking</span>
              <span className="flex items-center gap-2 font-semibold text-[#0B1B32]">
                {MANUAL_TRACKING}
                <button
                  type="button"
                  aria-label={trackingCopied ? "Tracking copied" : "Copy tracking number"}
                  onClick={copyTracking}
                  className="text-neutral-500"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <rect
                      x="8"
                      y="8"
                      width="11"
                      height="11"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M6 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                  </svg>
                </button>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={goHomeFromManualBooked}
            className="mt-5 flex h-11 w-full items-center justify-center rounded-2xl bg-[#F25010] text-sm font-semibold text-white transition-all hover:bg-[#D4450E] active:scale-[0.98] active:bg-[#B83B0C] sm:h-12 sm:text-base"
          >
            Back to home
          </button>

          {legacyFormOnly ? (
            <button
              type="button"
              onClick={() => resetManualBooking()}
              className="mt-3 w-full rounded-lg border border-neutral-300 bg-white py-3.5 text-[15px] font-semibold text-[#0B1B32]"
            >
              Book another parcel
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  if (legacyFormOnly) {
    return null;
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F7F8FA]">
      <header className="shrink-0 px-4 pb-4 pt-10 sm:px-5 sm:pt-12">
        <div className="flex w-full justify-start">
          <Image
            src="/ppgo-label.png"
            alt="PPGO"
            width={932}
            height={189}
            priority
            unoptimized
            className="block h-[2.75rem] w-auto max-w-full object-contain object-left"
          />
        </div>
        <h1 className="mt-4 text-[1.75rem] font-bold leading-[1.2] tracking-tight text-[#0B1B32] sm:text-[2rem]">
          Hi, I&apos;m PPGO
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-snug text-[#5C6570] sm:text-[16px]">
          {WELCOME_PARCEL_INTRO}
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pb-8 sm:px-5">
        <OptionCard
          tone="prompt"
          recommended={!formHubOnly}
          comingSoon={formHubOnly}
          title="Chat with me"
          detail="Tell me what you're sending — I'll help you"
          icon={<PromptIcon />}
          onClick={() => openAiBooking()}
        />
        <OptionCard
          tone="voice"
          comingSoon={formHubOnly}
          title="Speak to me"
          detail="Let's figure out what we are sending"
          icon={<MicIcon />}
          onClick={() => setScreen("voice")}
        />

        <div
          className={
            formHubOnly
              ? "mt-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
              : "mt-auto border-t border-neutral-200/90 pt-5"
          }
        >
          <p className="px-1 text-center text-[13px] leading-snug text-neutral-500">
            {formHubOnly
              ? "Use the standard booking form"
              : "Prefer to type it all out?"}
          </p>
          <button
            type="button"
            onClick={() => setScreen("manual")}
            className={
              formHubOnly
                ? "mt-2 flex w-full items-center justify-center rounded-2xl border border-[#F25010] bg-[#F25010] px-4 py-3.5 text-center transition hover:bg-[#D4450E] active:scale-[0.99]"
                : "mt-2 flex w-full items-center justify-center rounded-2xl border border-neutral-200 bg-white px-4 py-3.5 text-center shadow-sm transition active:scale-[0.99]"
            }
          >
            <span className="min-w-0">
              <span
                className={
                  formHubOnly
                    ? "block text-[15px] font-bold text-white"
                    : "block text-[15px] font-semibold text-[#0B1B32]"
                }
              >
                Standard booking form
              </span>
              <span
                className={
                  formHubOnly
                    ? "mt-0.5 block text-[13px] leading-snug text-white/90"
                    : "mt-0.5 block text-[13px] leading-snug text-neutral-500"
                }
              >
                {formHubOnly
                  ? "Step-by-step fields — only option available here"
                  : "Step-by-step fields if you prefer not to chat or speak"}
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function mobileRestDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("61")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.startsWith("4")) digits = digits.slice(1);
  return digits.slice(0, 8);
}

function formatMobileRest(digits: string): string {
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
}

function formatAuMobileLocalDisplay(rest8: string): string {
  const rest = rest8.replace(/\D/g, "").slice(0, 8);
  if (!rest) return "";
  return `04${formatMobileRest(rest)}`;
}

const CONTENTS_CATEGORIES = [
  { id: "electronics", label: "Electronics", icon: <span aria-hidden>💻</span> },
  { id: "clothing", label: "Clothing & Fashion", icon: <ShirtIcon /> },
  { id: "food", label: "Food & Perishables", icon: <span aria-hidden>🍎</span> },
  { id: "fragile", label: "Fragile Items", icon: <span aria-hidden>⚠️</span> },
  { id: "sporting", label: "Sporting Goods", icon: <span aria-hidden>⚽</span> },
  { id: "books", label: "Books & Media", icon: <span aria-hidden>📚</span> },
  { id: "health", label: "Health & Beauty", icon: <span aria-hidden>💊</span> },
  { id: "household", label: "Household Items", icon: <span aria-hidden>🏠</span> },
  { id: "other", label: "Other", icon: <span aria-hidden>📦</span> },
];

function ShirtIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 5.5 4.5 7.5 6.5 11 8 10v8.5h8V10l1.5 1 2-3.5L16 5.5 14.5 7h-5L8 5.5Z"
        fill="#1F8A4C"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12.5 9.2 17 19 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PenIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 20h4l10.5-10.5a1.8 1.8 0 0 0 0-2.5l-.5-.5a1.8 1.8 0 0 0-2.5 0L5 17v3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 7.5 16.5 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ShieldIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M12 3.5 19 6.5v5.2c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.5L12 3.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function storeSuburb(address: string) {
  const locality = address.split(",")[1]?.trim() ?? "";
  return locality.replace(/\s+(NSW|QLD|VIC|SA|WA|TAS|NT|ACT)\s+\d{4}$/, "");
}

function storeStreetLine(address: string) {
  const parts = address.split(",").map((part) => part.trim());
  if (parts.length <= 2) return parts[0] ?? address;
  return parts.slice(0, -1).join(", ");
}

function storeHoursLabel(hours: string) {
  return hours.replace(/^Wed\s/, "");
}

const COLLECT_AREA_LABEL = "Melbourne 3000";

const COLLECT_STORES = [
  {
    id: "trenery",
    name: "Trenery (David Jones)",
    address: "310 Bourke St, Melbourne VIC 3000",
    km: 0.8,
    hours: "Tue 9:30am – 7pm",
    top: "54%",
    left: "46%",
  },
  {
    id: "king-ink",
    name: "King Ink Printing",
    address: "Shop 3, Ground floor, 520 Collins St, Melbourne VIC 3000",
    km: 1.4,
    hours: "Tue 9am – 4:30pm",
    top: "62%",
    left: "58%",
  },
  {
    id: "bourke-news",
    name: "Bourke St News",
    address: "250 Bourke St, Melbourne VIC 3000",
    km: 2.3,
    hours: "Mon 7am – 9pm",
    top: "50%",
    left: "40%",
  },
  {
    id: "flinders",
    name: "Flinders Parcel Locker",
    address: "120 Flinders St, Melbourne VIC 3000",
    km: 2.9,
    hours: "24 hours",
    top: "70%",
    left: "52%",
  },
  {
    id: "queen-vic",
    name: "Queen Victoria Market Collect",
    address: "513 Elizabeth St, Melbourne VIC 3000",
    km: 4.1,
    hours: "Tue 6am – 3pm",
    top: "32%",
    left: "44%",
  },
  {
    id: "southbank",
    name: "Southbank Hub",
    address: "1 Southbank Blvd, Southbank VIC 3006",
    km: 5.6,
    hours: "Mon 8am – 8pm",
    top: "78%",
    left: "48%",
  },
  {
    id: "carlton",
    name: "Carlton Post Shop",
    address: "217 Grattan St, Carlton VIC 3053",
    km: 7.8,
    hours: "Mon 9am – 5pm",
    top: "22%",
    left: "56%",
  },
];

function CollectStorePushpinIcon({ size = 22 }: { size?: number }) {
  const gradId = useId().replace(/:/g, "");
  const height = Math.round(size * (27 / 22));
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 22 27"
      fill="none"
      aria-hidden
      className="block"
    >
      <defs>
        <radialGradient
          id={gradId}
          cx="0.38"
          cy="0.32"
          r="0.62"
          fx="0.32"
          fy="0.28"
        >
          <stop offset="0%" stopColor="#FFA8C0" />
          <stop offset="45%" stopColor="#EA5C75" />
          <stop offset="100%" stopColor="#CF3D5A" />
        </radialGradient>
      </defs>
      <circle cx="11" cy="9.2" r="7.2" fill={`url(#${gradId})`} />
      <ellipse
        cx="8.4"
        cy="6.8"
        rx="2.4"
        ry="1.9"
        fill="#fff"
        fillOpacity="0.58"
      />
      <ellipse
        cx="12.8"
        cy="10.5"
        rx="1"
        ry="0.7"
        fill="#D94D67"
        fillOpacity="0.25"
      />
      <path
        d="M10.35 16.1h1.3v7.8c0 .45-.55 1.05-.9 1.05h-.5c-.35 0-.9-.55-.9-1.05v-7.8Z"
        fill="#9AA3AF"
      />
      <rect x="9.1" y="15.2" width="3.8" height="1.15" rx="0.35" fill="#C2C9D1" />
    </svg>
  );
}

function ParcelPointPinIcon({
  size = 14,
  outline = false,
  fill = "#F25010",
}: {
  size?: number;
  outline?: boolean;
  fill?: string;
}) {
  if (outline) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden
      >
        <path
          d="M12 21.2s6.8-4.2 6.8-10.4a6.8 6.8 0 1 0-13.6 0c0 6.2 6.8 10.4 6.8 10.4Z"
          stroke="#F25010"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="10.2" r="2.15" fill="#F25010" />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      aria-hidden
    >
      <path d="M12 2.2a6.2 6.2 0 0 0-6.2 6.2c0 4.6 6.2 12.4 6.2 12.4s6.2-7.8 6.2-12.4A6.2 6.2 0 0 0 12 2.2Zm0 8.3a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2Z" />
    </svg>
  );
}

function CollectStorePicker({
  query,
  onQueryChange,
  radius,
  onRadiusChange,
  initialStoreId,
  onConfirm,
  onClose,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  radius: number;
  onRadiusChange: (value: number) => void;
  initialStoreId: string | null;
  onConfirm: (id: string) => void;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [radiusOpen, setRadiusOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialStoreId);
  const needle = query.trim().toLowerCase();
  const stores = COLLECT_STORES.filter((store) => {
    const matchesRadius = store.km <= radius;
    const matchesQuery =
      needle.length === 0 ||
      store.name.toLowerCase().includes(needle) ||
      store.address.toLowerCase().includes(needle);
    return matchesRadius && matchesQuery;
  });

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end overflow-hidden bg-black/25 p-0 backdrop-blur-md supports-[backdrop-filter]:bg-black/20">
      <div className="flex h-[88%] max-h-[88dvh] min-h-0 w-full flex-col overflow-hidden rounded-t-[20px] bg-white shadow-2xl">
        <div className="shrink-0 bg-white px-4 pb-3 pt-5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-neutral-400">
              PARCELPOINT
            </p>
            <h2 className="mt-0.5 text-[22px] font-bold leading-tight tracking-tight text-[#0A0A0A] sm:text-[24px]">
              Select Drop-off Store
            </h2>
            <span className="mt-3 inline-flex h-8 items-center gap-2 rounded-full border border-[#E5E5E5] bg-[#F5F5F5] px-3 text-[12px] font-medium leading-none text-[#0A0A0A]">
              <ParcelPointPinIcon size={14} outline />
              {COLLECT_AREA_LABEL}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#F5F5F5] text-neutral-600"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden
              className="block shrink-0"
            >
              <path
                d="M4 4l8 8M12 4 4 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </button>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="11" cy="11" r="6.5" stroke="#9CA3AF" strokeWidth="1.7" />
              <path d="M16 16.5 20 20.5" stroke="#9CA3AF" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search stores..."
              aria-label="Search stores"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0B1B32] outline-none placeholder:text-neutral-400"
            />
          </label>
          <div className="relative shrink-0">
            {radiusOpen ? (
              <button
                type="button"
                aria-label="Close radius list"
                onClick={() => setRadiusOpen(false)}
                className="fixed inset-0 z-10 cursor-default"
              />
            ) : null}
            <button
              type="button"
              aria-label="Search radius"
              aria-expanded={radiusOpen}
              onClick={() => setRadiusOpen((open) => !open)}
              className="relative z-20 flex items-center gap-2 rounded-xl border border-neutral-200 bg-white py-2.5 pl-3.5 pr-2.5 text-[14px] font-medium text-[#0A0A0A]"
            >
              {radius} km
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden className="text-neutral-500">
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            {radiusOpen ? (
              <div
                role="listbox"
                aria-label="Search radius"
                className="absolute right-0 top-[calc(100%+6px)] z-20 w-36 overflow-hidden rounded-xl border border-neutral-200 bg-white py-1 shadow-lg"
              >
                {[2, 5, 10].map((option) => {
                  const selected = option === radius;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onRadiusChange(option);
                        setRadiusOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-[14px] text-[#0B1B32] ${
                        selected ? "bg-[#FFF5F0]" : "hover:bg-[#F7F8FA]"
                      }`}
                    >
                      {option} km
                      {selected ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <path
                            d="M5 12.5 9.2 17 19 7"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
        </div>

        <div className="relative h-[212px] shrink-0 overflow-hidden bg-[#E8EDF2] sm:h-[236px]">
        <CollectStoreMap
          radiusKm={radius}
          stores={stores}
          selectedId={selectedId}
          onSelectStore={(id) => {
            setSelectedId(id);
            onConfirm(id);
          }}
          zoom={zoom}
        />
        <span className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-2 rounded-full bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#0A0A0A] shadow-[0_2px_8px_rgba(15,23,42,0.12)]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFE8DE] text-[12px] font-bold leading-none text-[#F25010]">
            {stores.length}
          </span>
          on map
        </span>
        {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ? (
          <div className="absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col overflow-hidden rounded-[2px] border border-neutral-200 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.3)]">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((value) => Math.min(1.6, value + 0.2))}
              className="flex h-[34px] w-[34px] items-center justify-center text-[18px] leading-none text-neutral-700"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((value) => Math.max(1, value - 0.2))}
              className="flex h-[34px] w-[34px] items-center justify-center border-t border-neutral-200 text-[18px] leading-none text-neutral-700"
            >
              −
            </button>
          </div>
        ) : null}
        </div>

        <div className="store-picker-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-4 pb-4 pt-3 sm:px-5">
          <div className="space-y-2.5 pb-1">
          {stores.length === 0 ? (
            <p className="py-6 text-center text-[14px] text-neutral-500">
              No stores in this area
            </p>
          ) : (
            stores.map((store) => (
                <div
                  key={store.id}
                  className="rounded-2xl border border-neutral-200/90 bg-white px-3.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-stretch gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full bg-[#ECEFF3]">
                      <CollectStorePushpinIcon size={15} />
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(store.id);
                        onConfirm(store.id);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="text-[14px] font-bold leading-snug text-[#0A0A0A]">
                          {store.name}
                        </span>
                        <span className="shrink-0 pt-0.5 text-[12px] tabular-nums leading-none text-[#717171]">
                          {store.km.toFixed(1)} km
                        </span>
                      </span>
                      <span className="mt-1 block text-[13px] leading-snug text-[#717171]">
                        {storeStreetLine(store.address)}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1 text-[13px] text-[#717171]">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#166534]">
                          OPEN
                        </span>
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden
                          className="text-[#A3A3A3]"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="8"
                            stroke="currentColor"
                            strokeWidth="1.6"
                          />
                          <path
                            d="M12 8v4.2l2.6 1.6"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span>{store.hours}</span>
                      </span>
                    </button>
                  </div>
                </div>
            ))
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatManualMoney(amount: number) {
  return `$${amount.toFixed(2)}`;
}

const MANUAL_GST_RATE = 0.1;

function computeManualPriceParts(input: {
  manualDelivery: "door" | "parcelpoint" | null;
  signatureOn: boolean;
  protectionOn: boolean;
  parcelValue: string;
  manualPackaging: "yes" | "no" | null;
  manualSize: string | null;
  appliedCoupon?: string | null;
}) {
  const deliveryAmount = input.manualDelivery === "parcelpoint" ? 9.95 : 11.5;
  const signatureAmount = input.signatureOn ? 3.5 : 0;
  const packagingAmount =
    input.manualPackaging === "yes" && input.manualSize !== "carryon" ? 2 : 0;
  const declaredValue = Number(input.parcelValue);
  const protectionAmount =
    declaredValue > 100 && input.protectionOn
      ? Math.round((declaredValue - 100) * 0.025 * 100) / 100
      : 0;
  const subtotalAmount =
    Math.round(
      (deliveryAmount + signatureAmount + packagingAmount + protectionAmount) *
        100,
    ) / 100;
  let discountAmount = 0;
  if (input.appliedCoupon?.toUpperCase() === "FULL100") {
    discountAmount = subtotalAmount;
  }
  const taxableSubtotal = Math.max(
    0,
    Math.round((subtotalAmount - discountAmount) * 100) / 100,
  );
  const gstAmount =
    Math.round(taxableSubtotal * MANUAL_GST_RATE * 100) / 100;
  const totalAmount =
    Math.round((taxableSubtotal + gstAmount) * 100) / 100;
  return {
    deliveryAmount,
    signatureAmount,
    packagingAmount,
    protectionAmount,
    discountAmount,
    gstAmount,
    subtotalAmount,
    totalAmount,
  };
}

function LucideTagIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="lucide lucide-tag shrink-0 text-neutral-400"
    >
      <path
        d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  );
}

function ManualCouponAppliedBanner({
  code,
  onRemove,
}: {
  code: string;
  onRemove: () => void;
}) {
  return (
    <div className="relative rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 pr-11">
      <p className="text-[14px] font-medium text-emerald-800">Coupon applied</p>
      <p className="mt-0.5 text-[15px] font-bold tracking-wide text-emerald-900">
        {code}
      </p>
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-100/80"
        aria-label="Remove coupon"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M6 6l12 12M18 6 6 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

function ManualCouponCodeSection({
  value,
  onChange,
  onApply,
}: {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
}) {
  const couponInputId = "manual-coupon-code";

  return (
    <div className="pt-2">
      <label
        htmlFor={couponInputId}
        className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600"
      >
        <LucideTagIcon size={12} />
        Coupon Code
      </label>
      <div className="flex items-center gap-2">
        <input
          id={couponInputId}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter code"
          aria-label="Coupon code"
          className="h-11 min-w-0 flex-1 rounded-xl border-2 border-neutral-200 bg-white px-4 text-[15px] text-[#0B1B32] outline-none placeholder:text-neutral-400 focus:border-[#F25010] focus:outline-none"
        />
        <button
          type="button"
          onClick={onApply}
          className="flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#F25010] bg-[#F25010] px-5 text-[15px] font-semibold text-white transition hover:bg-[#D4450E] active:scale-[0.99] active:bg-[#B83B0C]"
        >
          Apply
        </button>
      </div>
      <p className="mt-2 text-[13px] text-neutral-400">
        Try FULL100 for a 100% discount.
      </p>
    </div>
  );
}

function PriceLine({
  label,
  amount,
  strong,
  amountStrong,
  amountTone = "default",
}: {
  label: string;
  amount: string;
  strong?: boolean;
  amountStrong?: boolean;
  amountTone?: "default" | "savings";
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-[15px]">
      <span
        className={strong ? "font-bold text-[#0A0A0A]" : "text-neutral-500"}
      >
        {label}
      </span>
      <span
        className={
          amountStrong
            ? "text-[17px] font-bold text-[#0A0A0A]"
            : strong
              ? "font-bold text-[#0A0A0A]"
              : amountTone === "savings"
                ? "font-semibold text-emerald-600"
                : "font-medium text-[#0A0A0A]"
        }
      >
        {amount}
      </span>
    </div>
  );
}

function coverAmountLabel(value: string) {
  const amount = Number(value);
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
}

function IncludedProtectionCard({
  value,
  onConditions,
}: {
  value: string;
  onConditions: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border-2 border-[#F25010] bg-[#FFF5F0] px-3.5 py-3.5 text-left">
      <span className={addonIconShellClass}>
        <ShieldIcon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-[#0A0A0A]">
          Parcel Protection
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-neutral-500">
          Covers your parcel valued at {coverAmountLabel(value)}
        </span>
        <button
          type="button"
          onClick={onConditions}
          className="mt-1 text-left text-[13px] font-semibold text-[#F25010] underline underline-offset-2"
        >
          Parcel Protection conditions
        </button>
      </span>
      <span className="shrink-0 self-start pt-0.5 text-[15px] font-bold text-[#F25010]">
        Included
      </span>
    </div>
  );
}

function SignatureCard({
  selected,
  onToggle,
}: {
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Signature on Delivery"
      aria-pressed={selected}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle();
        }
      }}
      className={`cursor-pointer ${addonCardSurfaceClass(selected)}`}
    >
      <span className={addonIconShellClass}>
        <PenIcon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-[#0A0A0A]">
          Signature on Delivery
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-neutral-500">
          Recipient must sign upon delivery
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="text-[15px] font-bold text-[#0A0A0A]">$3.50</span>
        <AddonRadioMark selected={selected} />
      </span>
    </div>
  );
}

function PaidProtectionCard({
  value,
  selected,
  onToggle,
  onConditions,
}: {
  value: string;
  selected: boolean;
  onToggle: () => void;
  onConditions: () => void;
}) {
  const fee = Math.max(0, (Number(value) - 100) * 0.025);
  const feeLabel = `$${fee.toFixed(2)}`;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle();
        }
      }}
      className={`cursor-pointer ${addonCardSurfaceClass(selected)}`}
    >
      <span className={addonIconShellClass}>
        <ShieldIcon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-[#0A0A0A]">
          Parcel Protection
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-neutral-500">
          Covers your parcel valued at {coverAmountLabel(value)}
        </span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onConditions();
          }}
          className="mt-1 text-left text-[13px] font-semibold text-[#F25010] underline underline-offset-2"
        >
          Parcel Protection conditions
        </button>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="text-[15px] font-bold text-[#0A0A0A]">{feeLabel}</span>
        <AddonRadioMark selected={selected} />
      </span>
    </div>
  );
}

function AddonCard({
  title,
  price,
  icon,
  enabled,
  selected,
  onClick,
}: {
  title: string;
  price: string;
  icon: ReactNode;
  enabled: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  if (!enabled) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-[#F7F8FA] px-3.5 py-3.5 text-neutral-400">
        <span className="mt-0.5">{icon}</span>
        <span>
          <span className="block text-[15px] font-bold">{title}</span>
          <span className="mt-0.5 block text-[13px] italic leading-snug">
            Enter your parcel value above to enable add-ons.
          </span>
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border bg-white px-3.5 py-3.5 text-left text-[#0B1B32] ${
        selected ? "border-2 border-[#0B1B32]" : "border-neutral-200"
      }`}
    >
      <span className="mt-0.5 text-neutral-500">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{title}</span>
        <span className="mt-0.5 block text-[13px] text-neutral-500">{price}</span>
      </span>
    </button>
  );
}

const PROTECTION_POINTS = [
  "Up to $100 of Parcel Protection is included at no extra cost, based on your declared parcel value.",
  "For declared values over $100 additional protection can be selected for a fee.",
  "Claims are assessed in accordance with the Terms and Conditions and require proof of value and evidence of loss or damage.",
  "Any additional Parcel Protection must be selected before completing your booking.",
];

function ProtectionConditionsDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFF5F0] text-[#F25010]">
            <ShieldIcon />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 className="text-[18px] font-bold tracking-tight text-[#0B1B32]">
              Parcel Protection
            </h2>
            <p className="mt-0.5 text-[13px] leading-snug text-neutral-500">
              Free protection up to $100 against loss or damage during delivery.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center text-neutral-500"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <p className="mt-5 text-[15px] leading-relaxed text-[#0B1B32]">
          Parcel Protection covers your parcel for loss or damage, up to a
          declared value of $100, at no extra cost. For parcels valued over
          $100, additional cover is available for a fee, based on your declared
          value.
        </p>

        <div className="mt-5 rounded-xl bg-[#F7F8FA] px-4 py-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-neutral-500">
            WHAT YOU NEED TO KNOW
          </p>
          <ul className="mt-3 space-y-3">
            {PROTECTION_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span className="mt-0.5 text-[#F25010]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M5 12.5 9.2 17 19 7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-[14px] leading-snug text-[#3F4752]">{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-[14px] text-neutral-600">
          Terms, claim timeframes and exclusions apply.
        </p>
        <p className="mt-2 text-[14px] text-[#0B1B32]">
          View{" "}
          <button
            type="button"
            className="font-semibold text-[#F25010] underline underline-offset-2"
          >
            Terms &amp; Conditions
          </button>
          .
        </p>
        </div>
      <div className="shrink-0 px-4 pb-4 pt-2 sm:px-5">
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-[#F25010] py-3.5 text-[16px] font-bold text-white"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function ProhibitedGoodsDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-white">
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
        <h2 className="text-[18px] font-bold tracking-tight text-[#0B1B32]">
          Dangerous &amp; prohibited goods
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center text-neutral-500"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6 6l12 12M18 6 6 18"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-5">
        <div className="grid grid-cols-2 gap-3">
          {PROHIBITED_GOODS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-neutral-200 px-3 py-3"
            >
              <span className="text-[#F25010]">{item.icon}</span>
              <p className="mt-2 text-[14px] font-bold leading-snug text-[#0B1B32]">
                {item.title}
              </p>
              <p className="mt-1 text-[12px] leading-snug text-neutral-500">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProhibitedIcon({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      {children}
    </svg>
  );
}

const PROHIBITED_GOODS: { title: string; detail: string; icon: ReactNode }[] = [
  {
    title: "Illegal Goods",
    detail: "Illegal or stolen goods.",
    icon: (
      <ProhibitedIcon>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
        <path d="M7 17 17 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Weapons & Explosives",
    detail: "Firearms, weapons, ammunition, explosives and fireworks",
    icon: (
      <ProhibitedIcon>
        <path
          d="M8 4.5 16.5 19M16 4.5 7.5 19"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M6.5 6.5h3M14.5 6.5h3"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Hazardous Materials",
    detail:
      "Radioactive, corrosive, toxic, flammable, oxidising or otherwise hazardous substances",
    icon: (
      <ProhibitedIcon>
        <path
          d="M9 3.5h6M10 3.5v5L6.5 18a2 2 0 0 0 1.8 2.8h7.4A2 2 0 0 0 17.5 18L14 8.5v-5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M8.5 14h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Cash & Valuables",
    detail: "Cash, bullion, negotiable instruments, securities or similar valuables",
    icon: (
      <ProhibitedIcon>
        <rect x="3.5" y="6.5" width="17" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.7" />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Live Animals & Biological Materials",
    detail: "Live animals, human or animal remains and biological materials.",
    icon: (
      <ProhibitedIcon>
        <circle cx="8" cy="8" r="1.3" fill="currentColor" />
        <circle cx="12" cy="6.2" r="1.3" fill="currentColor" />
        <circle cx="16" cy="8" r="1.3" fill="currentColor" />
        <circle cx="6.4" cy="11.4" r="1.3" fill="currentColor" />
        <path
          d="M9.2 12.2c.6 2.6 2 4 2.8 4s2.2-1.4 2.8-4c.5 1.2 1.6 2.2 3 2.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Medicines",
    detail:
      "Prescription medicines, controlled drugs or pharmaceuticals unless accepted under the selected service.",
    icon: (
      <ProhibitedIcon>
        <rect
          x="8"
          y="3.5"
          width="8"
          height="17"
          rx="4"
          stroke="currentColor"
          strokeWidth="1.7"
          transform="rotate(35 12 12)"
        />
        <path d="M9.2 12h5.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Perishables",
    detail: "Perishable goods or goods requiring refrigeration or temperature control",
    icon: (
      <ProhibitedIcon>
        <path
          d="M12 3.5v17M12 12 6 8.5M12 12l6-3.5M12 12 6 15.5M12 12l6 3.5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </ProhibitedIcon>
    ),
  },
  {
    title: "Specialist Handling",
    detail:
      "Any goods requiring specialist handling that are not expressly accepted through PARCELPOINT Go",
    icon: (
      <ProhibitedIcon>
        <path
          d="M4 8.5 12 4.5l8 4v8l-8 4-8-4v-8Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M12 12.5 20 8.5M12 12.5v8M12 12.5 4 8.5" stroke="currentColor" strokeWidth="1.7" />
      </ProhibitedIcon>
    ),
  },
];

function ManualParcelValueField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const inputId = useId();
  return (
    <div className="block min-w-0">
      <label htmlFor={inputId} className={bookingFieldLabelClass}>
        Parcel Value ($) <span className="text-[#F25010]">*</span>
      </label>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="0.00"
        aria-label="Parcel Value ($)"
        className={bookingInputClass}
      />
    </div>
  );
}

function ManualInput({
  label,
  required,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const inputId = useId();
  return (
    <div className="block min-w-0">
      <label htmlFor={inputId} className={bookingFieldLabelClass}>
        {label}{" "}
        {required ? <span className="text-[#F25010]">*</span> : null}
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={bookingInputClass}
      />
    </div>
  );
}

function AustralianFlagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 90 60"
      width={24}
      height={16}
      className={`shrink-0 rounded-[2px] ring-1 ring-black/10 ${className ?? ""}`}
      aria-hidden
    >
      <rect width="90" height="60" fill="#012169" />
      <path stroke="#fff" strokeWidth="7" d="M0 0 45 30M45 0 0 30M22.5 0v30M0 15h45" />
      <path
        stroke="#C8102E"
        strokeWidth="4"
        d="M0 0 45 30M45 0 0 30M22.5 0v30M0 15h45"
      />
      <circle fill="#fff" cx="58" cy="12" r="4" />
      <circle fill="#fff" cx="72" cy="10" r="2.5" />
      <circle fill="#fff" cx="78" cy="22" r="2.5" />
      <circle fill="#fff" cx="70" cy="32" r="2.5" />
      <circle fill="#fff" cx="58" cy="28" r="2" />
      <polygon
        fill="#fff"
        points="50,48 53,56 61,56 55,61 57,69 50,64 43,69 45,61 39,56 47,56"
      />
    </svg>
  );
}

function ManualAuMobileField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const inputId = useId();
  return (
    <div className="block min-w-0">
      <label htmlFor={inputId} className={bookingFieldLabelClass}>
        Mobile <span className="text-[#F25010]">*</span>
      </label>
      <div className="flex h-11 overflow-hidden rounded-xl border border-neutral-200 bg-white focus-within:border-[#0A0A0A] focus-within:ring-2 focus-within:ring-[#0A0A0A]/20">
        <span className="flex h-full shrink-0 items-center gap-2 border-r border-neutral-200 bg-[#F7F8FA] px-3">
          <AustralianFlagIcon />
          <span className="text-[14px] font-medium text-neutral-600">+61</span>
        </span>
        <div className="flex h-full min-w-0 flex-1 items-center px-3">
          <input
            id={inputId}
            type="tel"
            inputMode="numeric"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="0412 345 678"
            aria-label="Mobile"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0A0A0A] outline-none placeholder:text-neutral-300"
          />
        </div>
      </div>
    </div>
  );
}

const MANUAL_BOOKING_REF = "PPG-48213";
const MANUAL_TRACKING = "MP8031920017";

const MANUAL_ADDRESSES = [
  "25 Spring St, Bondi Junction NSW 2022",
  "30 Oxford St, Bondi Junction NSW 2022",
  "45 Oxford St, Bondi Junction NSW 2022",
  "12 Newland St, Bondi Junction NSW 2022",
  "18 Latrobe Tce, Paddington QLD 4064",
  "142 Latrobe Tce, Paddington QLD 4064",
  "88 Given Tce, Paddington QLD 4064",
  "201 Latrobe Tce, Paddington QLD 4064",
];

const MANUAL_SIZE_ICON_SHELL_IDLE =
  "flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-white ring-1 ring-inset ring-neutral-200/90";

const MANUAL_SIZE_ICON_SHELL_SELECTED =
  "flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-inset ring-primary/30";

const MANUAL_SIZES = [
  {
    id: "satchel",
    label: "Satchel",
    limit: "Up to 500g",
    dims: "25x15x5 cm",
    weight: "500g",
    icon: "satchel" as const,
  },
  {
    id: "shoebox",
    label: "Shoebox",
    limit: "Up to 3kg",
    dims: "30x25x15 cm",
    weight: "3kg",
    icon: "box" as const,
  },
  {
    id: "briefcase",
    label: "Briefcase",
    limit: "Up to 5kg",
    dims: "40x30x15 cm",
    weight: "5kg",
    icon: "case" as const,
  },
  {
    id: "carryon",
    label: "Carry On",
    limit: "Up to 12kg",
    dims: "55x40x20 cm",
    weight: "12kg",
    icon: "luggage" as const,
  },
];

function SizeGlyph({
  kind,
}: {
  kind: (typeof MANUAL_SIZES)[number]["icon"];
}) {
  switch (kind) {
    case "satchel":
      return <ParcelIconSatchel className="shrink-0" />;
    case "box":
      return <ParcelIconShoebox className="shrink-0" />;
    case "case":
      return <ParcelIconBriefcase className="shrink-0" />;
    case "luggage":
      return <ParcelIconCarryOn className="shrink-0" />;
    default:
      return null;
  }
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="6.5" stroke="#9CA3AF" strokeWidth="1.75" />
      <path d="M16 16.5 20 20.5" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
