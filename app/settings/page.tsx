import PageHeader from "@/components/PageHeader";
import SettingsView from "@/components/settings/SettingsView";
import { realTodayInLagos } from "@/lib/clock";
import { serverDemoActive, serverToday } from "@/lib/server-today";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
      <PageHeader title="Settings" today={serverToday()} demo={serverDemoActive()} />
      <SettingsView realToday={realTodayInLagos()} />
    </div>
  );
}
