import { FC, ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/spinner";
import { useUserContext } from "@/context/user-context";
import { useMemberships } from "@/hooks/use-memberships";
import { canViewAnalytics } from "@/lib/analytics";

import { StatusMessage } from "./status-message";

/**
 * Renders the analytics only for moderators and up. The permission depends on
 * the selected room, so people without it get a message and the room selector
 * instead of a redirect.
 */
export const AnalyticsAccess: FC<{ children: ReactNode }> = ({ children }) => {
  const { user, membership } = useUserContext();
  const memberships = useMemberships(user?.id);

  if (canViewAnalytics({ isRoot: user?.isRoot, role: membership?.role })) {
    return children;
  }

  // Memberships restored from the persisted cache can be days old, so nobody
  // is turned away before the first refetch answers.
  const isChecking =
    memberships.isPending ||
    (memberships.isFetching && !memberships.isFetchedAfterMount);

  if (isChecking) {
    return (
      <StatusMessage>
        <LoadingSpinner onBackground />
        <p>Revisando tus permisos...</p>
      </StatusMessage>
    );
  }

  if (memberships.isError && !memberships.data) {
    return (
      <StatusMessage role="alert">
        <p>No fue posible revisar tus permisos.</p>
        <Button onClick={() => void memberships.refetch()}>Reintentar</Button>
      </StatusMessage>
    );
  }

  return (
    <StatusMessage>
      <p>
        Las estadísticas son para moderadores y administradores del salón. No
        tienes ese rol en el salón seleccionado.
      </p>
      <Button asChild>
        <Link to="/app">Volver al inicio</Link>
      </Button>
    </StatusMessage>
  );
};
