import { ChevronLeft, ChevronRight } from "lucide-react";
import { FC, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LoadingSpinner } from "@/components/ui/spinner";
import { useRoomContext } from "@/context/room-context";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useRoomVisitors, VisitorsFilter } from "@/hooks/use-room-analytics";
import { formatCount } from "@/lib/analytics";
import { formatEntryTime } from "@/lib/analytics-period";
import { cn } from "@/lib/utils";

import { PersonName } from "./person-name";
import { StatusMessage } from "./status-message";

export interface VisitorsSelection {
  title: string;
  description: string;
  filter: VisitorsFilter;
  /** Opens the neighboring date. Absent when the selection has no neighbors. */
  onPrevious?: () => void;
  onNext?: () => void;
  hasNeighbors: boolean;
}

interface Props {
  selection: VisitorsSelection | null;
  onClose: () => void;
}

export const VisitorsSheet: FC<Props> = ({
  selection: currentSelection,
  onClose,
}) => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const openerRef = useRef<Element | null>(null);
  // Keeps the content in place while the sheet slides out.
  const lastSelectionRef = useRef(currentSelection);
  const selection = currentSelection ?? lastSelectionRef.current;

  useEffect(() => {
    if (currentSelection) lastSelectionRef.current = currentSelection;
  }, [currentSelection]);

  return (
    <Sheet
      open={!!currentSelection}
      onOpenChange={(open) => !open && onClose()}
    >
      {selection && (
        <SheetContent
          side={isDesktop ? "right" : "bottom"}
          onOpenAutoFocus={() => {
            openerRef.current = document.activeElement;
          }}
          // The sheet has no trigger of its own, so Radix can't know where the
          // focus was.
          onCloseAutoFocus={(event) => {
            event.preventDefault();

            if (openerRef.current instanceof HTMLElement) {
              openerRef.current.focus();
            }
          }}
          className={cn(
            "flex flex-col border-primary text-white data-[state=closed]:duration-200 data-[state=open]:duration-300 motion-reduce:!animate-none motion-reduce:!transition-none",
            isDesktop ? "w-full" : "h-[80dvh] rounded-t-lg border-t-2 p-4",
          )}
        >
          <SheetHeader className="pr-8 text-left">
            <SheetTitle>{selection.title}</SheetTitle>
            <SheetDescription className="text-neutral-300">
              {selection.description}
            </SheetDescription>
          </SheetHeader>
          {selection.hasNeighbors && (
            <div className="flex gap-2">
              <Button
                variant="textPrimary"
                aria-disabled={!selection.onPrevious}
                onClick={selection.onPrevious}
                className="flex-1 gap-1 text-white aria-disabled:pointer-events-none aria-disabled:opacity-50"
              >
                <ChevronLeft aria-hidden className="h-4 w-4" />
                Anterior
              </Button>
              <Button
                variant="textPrimary"
                aria-disabled={!selection.onNext}
                onClick={selection.onNext}
                className="flex-1 gap-1 text-white aria-disabled:pointer-events-none aria-disabled:opacity-50"
              >
                Siguiente
                <ChevronRight aria-hidden className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <Visitors filter={selection.filter} />
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
};

const Visitors: FC<{ filter: VisitorsFilter }> = ({ filter }) => {
  const { selectedRoom } = useRoomContext();
  const { data, error, isFetching, refetch } = useRoomVisitors(
    selectedRoom,
    filter,
  );

  if (!data) {
    if (error && !isFetching) {
      return (
        <StatusMessage role="alert">
          <p>{error.message}.</p>
          <Button onClick={() => void refetch()}>Reintentar</Button>
        </StatusMessage>
      );
    }

    return (
      <StatusMessage>
        <LoadingSpinner onBackground />
        <p className="sr-only">Cargando personas</p>
      </StatusMessage>
    );
  }

  if (data.visitors.length === 0) {
    return (
      <StatusMessage>
        <p>
          {data.accesses > 0
            ? "Estos accesos no tienen una persona registrada."
            : "Nadie entró."}
        </p>
      </StatusMessage>
    );
  }

  const sameDay = filter.start === filter.end ? filter.start : undefined;

  return (
    <>
      <p className="pb-2 text-sm text-neutral-300">
        {formatCount(data.visitors.length, "persona", "personas")},{" "}
        {formatCount(data.accesses, "acceso", "accesos")}
      </p>
      <ul>
        {data.visitors.map(({ person, accesses, firstAt, lastAt }) => (
          <li
            key={person.id}
            className="flex items-start justify-between gap-3 border-t border-neutral-800 py-2"
          >
            <div className="min-w-0">
              <PersonName person={person} />
              <p className="text-sm text-neutral-400">
                {accesses === 1
                  ? formatEntryTime(firstAt, sameDay)
                  : `Primero: ${formatEntryTime(
                      firstAt,
                      sameDay,
                    )}. Último: ${formatEntryTime(lastAt, sameDay)}`}
              </p>
            </div>
            <span className="shrink-0 tabular-nums">
              {formatCount(accesses, "acceso", "accesos")}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
};
