import { FC } from "react";

import type { Person } from "@/hooks/use-room-analytics";
import { formatPersonName } from "@/lib/analytics";

export const PersonName: FC<{ person: Person }> = ({ person }) => (
  <span className="flex min-w-0 flex-wrap items-center gap-x-2">
    <span className="min-w-0 break-words">{formatPersonName(person)}</span>
    {person.isFormerMember && (
      <span className="shrink-0 rounded-full border border-neutral-500 px-2 text-xs text-neutral-300">
        Exmiembro
      </span>
    )}
  </span>
);
