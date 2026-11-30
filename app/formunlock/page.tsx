import { AppMobileShell } from "@/components/welcome/AppMobileShell";
import { WelcomeScreen } from "@/components/welcome/WelcomeScreen";

export default function FormUnlockHomePage() {
  return (
    <AppMobileShell>
      <WelcomeScreen formHubOnly bookingBasePath="/formunlock/ai-booking" />
    </AppMobileShell>
  );
}