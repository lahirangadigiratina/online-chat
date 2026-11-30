"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppMobileShell } from "./AppMobileShell";
import { AiAssistedBookingFlow } from "./AiAssistedBookingFlow";
import {
  type AiBookingDemo,
  type AiBookingStarter,
  aiBookingStarterPrefill,
} from "@/lib/ai-booking-recommendations";

function AiBookingContent({
  exitHref,
  formsUnlockMode,
}: {
  exitHref: string;
  formsUnlockMode?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("demo");
  const initialDemo: AiBookingDemo | null =
    raw === "gift80" || raw === "dress400" ? raw : null;
  const starterRaw = params.get("starter");
  const initialStarter: AiBookingStarter | null =
    starterRaw === "cost" ||
    starterRaw === "size" ||
    starterRaw === "packaging" ||
    starterRaw === "valueHelp"
      ? starterRaw
      : null;
  const starterPrefill = initialStarter
    ? aiBookingStarterPrefill(initialStarter)
    : null;
  const initialAutoSubmitMessage = params.get("message")?.trim() || null;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <AiAssistedBookingFlow
        initialDemo={initialDemo}
        initialStarter={initialStarter}
        initialComposerPrefill={starterPrefill}
        initialAutoSubmitMessage={initialAutoSubmitMessage}
        formsUnlockMode={formsUnlockMode}
        onExit={() => router.push(exitHref)}
      />
    </div>
  );
}

export function AiBookingPageView({
  exitHref,
  formsUnlockMode,
}: {
  exitHref: string;
  formsUnlockMode?: boolean;
}) {
  return (
    <AppMobileShell>
      <div className="flex min-h-0 flex-1 flex-col">
        <Suspense
          fallback={
            <div className="flex h-full min-h-[50vh] items-center justify-center text-[15px] text-neutral-400">
              Loading…
            </div>
          }
        >
          <AiBookingContent
            exitHref={exitHref}
            formsUnlockMode={formsUnlockMode}
          />
        </Suspense>
      </div>
    </AppMobileShell>
  );
}