import { FC, useEffect, useId } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRoomContext } from "@/context/room-context";
import { useUserContext } from "@/context/user-context";
import {
  RoomPeople,
  usePersonProfile,
  useRoomPeople,
} from "@/hooks/use-room-analytics";
import { formatPersonName } from "@/lib/analytics";

import { Profile } from "./profile";
import { QueryResult } from "../query-result";
import { StatusMessage } from "../status-message";

const PERSON_PARAM = "person";

export const ProfileTab: FC = () => {
  const { selectedRoom } = useRoomContext();

  return (
    <QueryResult query={useRoomPeople(selectedRoom)}>
      {({ people }) =>
        people.length > 0 ? (
          <PersonPicker people={people} />
        ) : (
          <StatusMessage>
            <p>Aún no hay accesos de una persona registrada en este salón.</p>
          </StatusMessage>
        )
      }
    </QueryResult>
  );
};

const PersonPicker: FC<RoomPeople> = ({ people }) => {
  const labelId = useId();
  const { selectedRoom } = useRoomContext();
  const { user } = useUserContext();
  const [params, setParams] = useSearchParams();

  const isKnown = (id?: string | null) =>
    people.some(({ person }) => person.id === id);

  // A link can name someone who never entered the room its reader has selected.
  const personParam = params.get(PERSON_PARAM);
  const personId = [personParam, user?.id].find(isKnown) ?? people[0].person.id;

  // Replaces the address instead of adding to the history, as the period of
  // the first tab does.
  const setPerson = (id: string) =>
    setParams(
      (current) => {
        current.set(PERSON_PARAM, id);

        return current;
      },
      { replace: true },
    );

  // The address always names the person on screen, so a copied link shows the
  // same one to its reader.
  useEffect(() => {
    if (personParam !== personId) setPerson(personId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personParam, personId]);

  const query = usePersonProfile(selectedRoom, personId);

  return (
    <>
      <div className="flex max-w-xl flex-col gap-2">
        <span id={labelId} className="text-sm text-neutral-300">
          Persona
        </span>
        <Select value={personId} onValueChange={setPerson}>
          <SelectTrigger
            aria-labelledby={labelId}
            className="h-11 border-primary bg-primary/20 text-base text-white ring-primary focus:ring-offset-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-[min(24rem,var(--radix-select-content-available-height))] max-w-[calc(100vw-1.5rem)]">
            {people.map(({ person }) => (
              <SelectItem
                key={person.id}
                value={person.id}
                className="min-h-10 md:min-h-8"
              >
                {formatPersonName(person)}
                {person.isFormerMember && " (exmiembro)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <QueryResult query={query}>
        {(profile) => <Profile profile={profile} />}
      </QueryResult>
    </>
  );
};
