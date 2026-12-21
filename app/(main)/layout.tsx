import { AppShell } from "@/components/AppShell";
import { Feedback } from "@/components/Feedback";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      {children}
      <Feedback />
    </AppShell>
  );
}
