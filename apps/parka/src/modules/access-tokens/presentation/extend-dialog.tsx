import { useState } from 'react';
import { closeModal } from '@/shared/router/modal-stack';
import { fromDateTimeInput, localDay, today } from '@/shared/date/date';
import { Button, Field, Input } from '@/shared/ui/controls';
import { ModalFooter } from '@/shared/ui/modal-footer';
import type { AccessToken, TokenId } from '../domain/models';
import { useContext } from './context';
import { ModalShell } from './modal-shell';

const DAY_MS = 86_400_000;

/** Picked day → end of that local day, or `null` when empty or not after `now` and `current`. */
const toExpiry = (day: string, current: string, now: Date): string | null => {
  const at = fromDateTimeInput(`${day}T23:59`);
  if (!at) return null;
  const time = new Date(at).getTime();
  return time > now.getTime() && time > new Date(current).getTime() ? at : null;
};

/** Picks the new expiry day of a token; never earlier than today or the current expiry. */
export const ExtendDialog = ({
  modal,
  token,
}: {
  modal: string;
  token: AccessToken;
}) => {
  const ctx = useContext();
  const [now] = useState(() => new Date());
  const current = token.expiresAt ?? now.toISOString();
  const earliest = today() > localDay(current) ? today() : localDay(current);
  const [day, setDay] = useState(() =>
    localDay(
      new Date(
        Math.max(now.getTime(), new Date(current).getTime()) +
          (token.ttlDays ?? 30) * DAY_MS,
      ),
    ),
  );
  const expiry = toExpiry(day, current, now);

  return (
    <ModalShell
      modal={modal}
      data-e2e="access-tokens:extend-form"
      title={`Przedłuż token „${token.name}”`}
      description="Wybierz dzień, do końca którego token ma działać."
    >
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!expiry) return;
          closeModal(modal);
          ctx.extend(token.id as TokenId, expiry);
        }}
      >
        <Field
          label="Nowy termin ważności"
          required
          hint={
            expiry
              ? 'Token działa do końca wybranego dnia.'
              : 'Wybierz dzień późniejszy niż obecny termin i dzisiejszy.'
          }
        >
          <Input
            type="date"
            min={earliest}
            value={day}
            data-e2e="access-tokens:extend-date"
            onChange={(e) => setDay(e.target.value)}
          />
        </Field>
        <ModalFooter>
          <Button
            type="submit"
            data-e2e="access-tokens:extend-submit"
            disabled={!expiry}
          >
            Przedłuż
          </Button>
        </ModalFooter>
      </form>
    </ModalShell>
  );
};
