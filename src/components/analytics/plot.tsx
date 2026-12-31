import { FC, lazy, Suspense } from "react";

import { LoadingSpinner } from "@/components/ui/spinner";

import type { PlotProps } from "./plot-config";

// A failed download, such as offline or after a new deploy, must not take the
// page down. The table below the chart still has every number.
const PlotCanvas = lazy<FC<PlotProps>>(() =>
  import("./plot-canvas").catch(() => ({ default: PlotUnavailable })),
);

const PlotUnavailable: FC<PlotProps> = () => (
  <p
    role="alert"
    className="relative z-10 flex h-full items-center justify-center bg-muted px-4 text-center text-neutral-300"
  >
    No fue posible descargar la gráfica. Recarga la página o consulta la tabla.
  </p>
);

const PlotLoading = () => (
  <div className="flex h-full items-center justify-center">
    <LoadingSpinner onBackground />
  </div>
);

/** Fills its container, which must have a height. */
export const Plot: FC<PlotProps> = (props) => (
  <Suspense fallback={<PlotLoading />}>
    <PlotCanvas {...props} />
  </Suspense>
);
