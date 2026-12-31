import { FC, ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

interface Props {
  title: string;
  className?: string;
  children: ReactNode;
}

export const Section: FC<Props> = ({ title, className, children }) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <h2 id={titleId} className="font-poppins text-xl font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
};

export const Panel: FC<{ className?: string; children: ReactNode }> = ({
  className,
  children,
}) => (
  <div
    className={cn(
      "flex min-w-0 flex-col gap-3 rounded-md border-2 border-primary/50 bg-panel p-3 md:p-4",
      className,
    )}
  >
    {children}
  </div>
);

/** A panel that is a section of its own. */
export const TitledPanel: FC<Props> = ({ title, className, children }) => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <Panel className={className}>
        <h2 id={titleId} className="text-balance font-medium">
          {title}
        </h2>
        {children}
      </Panel>
    </section>
  );
};

export const PanelNote: FC<{ children: ReactNode }> = ({ children }) => (
  <p className="text-pretty text-sm text-neutral-400">{children}</p>
);
