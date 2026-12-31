import type { UseQueryResult } from "@tanstack/react-query";
import { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { StatusMessage } from "./status-message";

interface Props<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

/** The data of a query, or its loading or error message. */
export const QueryResult = <T,>({
  query: { data, error, isFetching, isPlaceholderData, refetch },
  children,
}: Props<T>) => {
  if (data !== undefined) {
    return (
      <div
        aria-busy={isPlaceholderData}
        className={cn(
          "flex flex-col gap-6 transition-opacity duration-150",
          isPlaceholderData && "pointer-events-none opacity-50",
        )}
      >
        {children(data)}
      </div>
    );
  }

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
      <p>Cargando estadísticas...</p>
    </StatusMessage>
  );
};
