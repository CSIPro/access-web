import { AnalyticsAccess } from "@/components/analytics/analytics-access";
import { RoomAnalytics } from "@/components/analytics/room-analytics";
import { Header } from "@/components/header/header";
import { PibleScanner } from "@/components/pible/pible-scanner";

export const AnalyticsPage = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center bg-muted">
      <Header title="Estadísticas" />
      <main className="flex w-full max-w-7xl flex-col gap-4 p-3 md:p-6">
        <AnalyticsAccess>
          <RoomAnalytics />
        </AnalyticsAccess>
        <div className="h-32" />
      </main>
      <PibleScanner />
    </div>
  );
};
