import { useEffect, useEffectEvent, useState } from 'react';
import type { Change } from '../domain/models';
import { useContext } from './context';

/**
 * Saving from a form: the submit spins, the form closes once the server took
 * the change (which then appears on the list behind), and stays open with its
 * values when it did not.
 */
export const useSave = (onSaved: () => void) => {
  const ctx = useContext();
  const [ticket, setTicket] = useState<string | null>(null);
  const status = ctx.useStatus(ticket);
  const saved = useEffectEvent(onSaved);

  useEffect(() => {
    if (status === 'saved') saved();
  }, [status]);

  // Closed while saving: the optimistic change shows at once.
  useEffect(() => {
    if (ticket === null) return;
    return () => ctx.release(ticket);
  }, [ticket, ctx]);

  return {
    saving: status === 'pending' || status === 'saved',
    save: (change: Change) => setTicket(ctx.commit(change, true)),
  };
};
