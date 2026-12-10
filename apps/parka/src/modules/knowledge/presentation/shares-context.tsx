import { useCallback, useState } from 'react';
import { context } from '@repo/react-kit/context';
import { errorMessage } from '@/shared/errors/error-message';
import { openModal } from '@/shared/router/modal-stack';
import { newTempId, isTempId } from '../domain/ids';
import type { CatalogId, ReelId, TopicId } from '../domain/models';
import type { Share, ShareInput } from '../domain/shares';
import {
  fetchShares,
  postShare,
  putShare,
  removeShare,
  ShareRequestError,
} from '../integration/shares-repository';
import { useContext } from './context';
import { editShareModal, NEW_SHARE_MODAL } from './modal-ids';

export type SharesStatus = 'idle' | 'loading' | 'ready' | 'error';

/** The form a rejected save came from, so nothing typed is lost. */
type Draft = { modal: string; input: ShareInput };

const placeholder = (
  input: ShareInput,
  id: string,
  previous?: Share,
): Share => ({
  id,
  slug: input.slug || previous?.slug || '…',
  name: input.name,
  hasPassword:
    input.password.action === 'set'
      ? true
      : input.password.action === 'clear'
        ? false
        : (previous?.hasPassword ?? false),
  expiresAt: input.expiresAt,
  maxViews: input.maxViews,
  viewCount: input.resetViews ? 0 : (previous?.viewCount ?? 0),
  createdAt: previous?.createdAt ?? new Date().toISOString(),
  catalogIds: input.catalogIds as CatalogId[],
  topicIds: input.topicIds as TopicId[],
  reelIds: input.reelIds as ReelId[],
  reelTopics: previous?.reelTopics ?? {},
});

const SLUG_TAKEN = 'conflict';

/** Opens the form again once the one just closed has left the URL (stepping Back is async). */
const reopen = (modal: string): void => {
  const open = () =>
    new URLSearchParams(window.location.search).getAll('modal').includes(modal);
  if (!open()) return openModal(modal);
  window.addEventListener('popstate', () => openModal(modal), { once: true });
};

/**
 * Share links of the owner: read once when the first share dialog opens, then
 * changed optimistically (toast on the way, rollback and a retry on failure).
 * Kept apart from the module store: sharing never touches MCP or the topic data.
 */
export const [SharesProvider, useShares] = context('KnowledgeShares', () => {
  const { notify } = useContext();
  const [shares, setShares] = useState<Share[]>([]);
  const [status, setStatus] = useState<SharesStatus>('idle');
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setShares(await fetchShares());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  /** Reads the list the first time a dialog needs it. */
  const ensure = useCallback(() => {
    if (status === 'idle') void load();
  }, [status, load]);

  const failed = (
    title: string,
    code: string,
    error: unknown,
    retry?: () => void,
  ) =>
    notify({
      tone: 'error',
      title,
      code,
      description: errorMessage(error),
      retry,
    });

  const create = useCallback(
    (input: ShareInput) => {
      const id = newTempId<string>();
      setShares((list) => [placeholder(input, id), ...list]);
      postShare(input).then(
        (saved) => {
          setShares((list) => list.map((s) => (s.id === id ? saved : s)));
          notify({ tone: 'success', message: 'Dodano link.' });
        },
        (error: unknown) => {
          setShares((list) => list.filter((s) => s.id !== id));
          const taken =
            error instanceof ShareRequestError && error.type === SLUG_TAKEN;
          failed(
            taken ? 'Ten adres jest już zajęty' : 'Nie udało się dodać linku',
            taken
              ? 'KNOWLEDGE_SHARE_SLUG_TAKEN'
              : 'KNOWLEDGE_SHARE_CREATE_FAILED',
            error,
            taken ? undefined : () => create(input),
          );
          if (taken) {
            setDraft({ modal: NEW_SHARE_MODAL, input });
            reopen(NEW_SHARE_MODAL);
          }
        },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify],
  );

  const update = useCallback(
    (id: string, input: ShareInput) => {
      let previous: Share | undefined;
      setShares((list) =>
        list.map((s) => {
          if (s.id !== id) return s;
          previous = s;
          return placeholder(input, id, s);
        }),
      );
      putShare(id, input).then(
        (saved) => {
          setShares((list) => list.map((s) => (s.id === id ? saved : s)));
          notify({ tone: 'success', message: 'Zapisano link.' });
        },
        (error: unknown) => {
          setShares((list) =>
            list.map((s) => (s.id === id && previous ? previous : s)),
          );
          const taken =
            error instanceof ShareRequestError && error.type === SLUG_TAKEN;
          failed(
            taken ? 'Ten adres jest już zajęty' : 'Nie udało się zapisać linku',
            taken
              ? 'KNOWLEDGE_SHARE_SLUG_TAKEN'
              : 'KNOWLEDGE_SHARE_UPDATE_FAILED',
            error,
            taken ? undefined : () => update(id, input),
          );
          if (taken) {
            setDraft({ modal: editShareModal(id), input });
            reopen(editShareModal(id));
          }
        },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify],
  );

  const remove = useCallback(
    (id: string) => {
      let previous: Share | undefined;
      setShares((list) => {
        previous = list.find((s) => s.id === id);
        return list.filter((s) => s.id !== id);
      });
      removeShare(id).then(
        () => notify({ tone: 'success', message: 'Usunięto link.' }),
        (error: unknown) => {
          if (previous) {
            const back = previous;
            setShares((list) => [back, ...list]);
          }
          failed(
            'Nie udało się usunąć linku',
            'KNOWLEDGE_SHARE_DELETE_FAILED',
            error,
            () => remove(id),
          );
        },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify],
  );

  return {
    shares,
    status,
    ensure,
    reload: load,
    create,
    update,
    remove,
    isPending: (id: string) => isTempId(id),
    draft,
    clearDraft: () => setDraft(null),
  };
});
