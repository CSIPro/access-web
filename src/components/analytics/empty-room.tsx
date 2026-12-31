import { FC, ReactNode } from "react";

import { StatusMessage } from "./status-message";

export const EmptyRoom: FC<{ children?: ReactNode }> = ({ children }) => (
  <StatusMessage>
    <p className="text-lg font-medium text-white">
      Este salón aún no tiene accesos.
    </p>
    <p>
      Las estadísticas aparecerán con la primera entrada.
      {children}
    </p>
  </StatusMessage>
);
