import { FC, ReactNode } from "react";

interface Props {
  role?: "alert" | "status";
  children: ReactNode;
}

export const StatusMessage: FC<Props> = ({ role = "status", children }) => (
  <div
    role={role}
    className="flex min-h-64 w-full flex-col items-center justify-center gap-4 px-4 text-center text-neutral-300"
  >
    {children}
  </div>
);
