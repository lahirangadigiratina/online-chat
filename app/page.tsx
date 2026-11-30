import { AppMobileShell } from "@/components/welcome/AppMobileShell";
import { WelcomeScreen } from "@/components/welcome/WelcomeScreen";

export default function Home() {
  return (
    <AppMobileShell>
      <WelcomeScreen />
    </AppMobileShell>
  );
}