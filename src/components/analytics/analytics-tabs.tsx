import { FC, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { GenerationsTab } from "./generations/generations-tab";
import { HistoryTab } from "./history/history-tab";
import { ProfileTab } from "./profile/profile-tab";
import { RoomAnalytics } from "./room-analytics";
import { ScheduleTab } from "./schedule/schedule-tab";

const TAB_PARAM = "tab";

// Links from before the tabs existed name no tab, and they open the first one.
const DEFAULT_TAB = "general";

const TABS: { value: string; label: string; Content: FC }[] = [
  { value: DEFAULT_TAB, label: "General", Content: RoomAnalytics },
  { value: "historia", label: "Historia", Content: HistoryTab },
  { value: "generaciones", label: "Generaciones", Content: GenerationsTab },
  { value: "perfil", label: "Perfil", Content: ProfileTab },
  { value: "horario", label: "Horario", Content: ScheduleTab },
];

export const AnalyticsTabs: FC = () => {
  const [params, setParams] = useSearchParams();
  const tabParam = params.get(TAB_PARAM);
  const tab = TABS.find(({ value }) => value === tabParam)?.value;
  const openTab = tab ?? DEFAULT_TAB;

  // Each tab has its own parameters in the address. They wait here while
  // another tab is open, so coming back finds the same period or person.
  const paramsByTab = useRef(new Map<string, URLSearchParams>());

  const changeTab = (nextTab: string) => {
    paramsByTab.current.set(openTab, params);

    const nextParams = new URLSearchParams(paramsByTab.current.get(nextTab));

    if (nextTab === DEFAULT_TAB) {
      nextParams.delete(TAB_PARAM);
    } else {
      nextParams.set(TAB_PARAM, nextTab);
    }

    // Replaces the address instead of adding to the history, so "back" leaves
    // the page no matter how many tabs were opened.
    setParams(nextParams, { replace: true });
  };

  return (
    <Tabs value={openTab} onValueChange={changeTab}>
      <TabsList
        aria-label="Estadísticas del salón"
        className="-mx-3 overflow-x-auto overflow-y-hidden px-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="flex-auto px-2 md:flex-none md:px-4"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map(({ value, Content }) => (
        <TabsContent
          key={value}
          value={value}
          className="mt-4 flex flex-col gap-4 data-[state=inactive]:hidden"
        >
          {/* Radix keeps a closing panel for one more render, enough for its
              content to write its parameters in the next tab's address. */}
          {value === openTab && <Content />}
        </TabsContent>
      ))}
    </Tabs>
  );
};
