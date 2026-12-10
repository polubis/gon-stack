import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import {
  SHARE_MAX_VIEWS,
  SHARE_PASSWORD_MAX_BYTES,
  SHARE_PASSWORD_MIN,
  SHARE_SLUG_PATTERN,
} from '@schemas/knowledge-shares';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { ClearableInput } from '@/shared/ui/clearable';
import { Button, Field, Input, Toggle } from '@/shared/ui/controls';
import { ModalFooter } from '@/shared/ui/modal-footer';
import { NumberInput } from '@/shared/ui/number-input';
import { PasswordInput } from '@/shared/ui/password-input';
import { CATALOG_NAME_MAX_LENGTH } from '../configuration/constraints';
import { countSelected, type Selection } from '../domain/share-selection';
import type { CatalogId, ReelId, TopicId } from '../domain/models';
import {
  shareUrl,
  type Share,
  type ShareInput,
  type ShareSecret,
} from '../domain/shares';
import { FieldError } from './field-error';
import { deleteShareModal } from './modal-ids';
import { ModalShell } from './modal-shell';
import { ShareTreePicker } from './share-tree-picker';
import { useShares } from './shares-context';

/** `datetime-local` value (`YYYY-MM-DDTHH:mm`, local time) of an ISO time. */
const toLocalInput = (iso: string): string => {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const tomorrowNoon = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(12, 0, 0, 0);
  return toLocalInput(date.toISOString());
};

/** Read in handlers, so a time limit is judged when the form is saved. */
const clock = (): number => Date.now();

const byteLength = (value: string): number =>
  new TextEncoder().encode(value).length;

const selectionOf = (source?: {
  catalogIds: string[];
  topicIds: string[];
  reelIds: string[];
}): Selection => ({
  catalogs: new Set(source?.catalogIds),
  topics: new Set(source?.topicIds),
  reels: new Set(source?.reelIds),
});

/** What a password field holds as the form shows it. */
type PasswordMode = 'keep' | 'clear' | 'set';

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));

/** Form of a link: name, address, password, time and view limits, and the access tree. Edits when `share` is given. */
export const ShareDialog = ({
  modal,
  share,
}: {
  modal: string;
  share?: Share;
}) => {
  const { create, update, draft, clearDraft } = useShares();
  // A rejected save (address taken) comes back with what was typed.
  const [restored] = useState(() => {
    const saved = draft?.modal === modal ? draft.input : undefined;
    if (saved) clearDraft();
    return saved;
  });

  const [name, setName] = useState(restored?.name ?? share?.name ?? '');
  const [slug, setSlug] = useState(restored?.slug ?? share?.slug ?? '');
  const hadPassword = share?.hasPassword ?? false;
  const [mode, setMode] = useState<PasswordMode>(
    restored ? restored.password.action : hadPassword ? 'keep' : 'clear',
  );
  const [password, setPassword] = useState(
    restored?.password.action === 'set' ? restored.password.value : '',
  );
  const initialExpiry = restored
    ? restored.expiresAt
    : (share?.expiresAt ?? null);
  const [limitTime, setLimitTime] = useState(initialExpiry !== null);
  const [expires, setExpires] = useState(
    initialExpiry ? toLocalInput(initialExpiry) : tomorrowNoon(),
  );
  const initialViews = restored ? restored.maxViews : (share?.maxViews ?? null);
  const [limitViews, setLimitViews] = useState(initialViews !== null);
  const [maxViews, setMaxViews] = useState(initialViews ?? 10);
  const [resetViews, setResetViews] = useState(restored?.resetViews ?? false);
  const [selection, setSelection] = useState<Selection>(() =>
    selectionOf(restored ?? share),
  );
  const [showErrors, setShowErrors] = useState(false);
  // Time limits are judged against the moment the form opened, and again at save.
  const [opened] = useState(clock);

  const trimmedName = name.trim();
  const trimmedSlug = slug.trim().toLowerCase();
  const settingPassword =
    mode === 'set' || (mode === 'clear' && password !== '');
  const validate = (now: number) => ({
    name: trimmedName ? null : 'Podaj nazwę linku.',
    slug:
      trimmedSlug && !SHARE_SLUG_PATTERN.test(trimmedSlug)
        ? 'Adres: 3-60 znaków, małe litery, cyfry i myślniki (nie na brzegach).'
        : null,
    password: settingPassword
      ? password.length < SHARE_PASSWORD_MIN
        ? `Hasło ma mieć co najmniej ${SHARE_PASSWORD_MIN} znaków.`
        : byteLength(password) > SHARE_PASSWORD_MAX_BYTES
          ? `Hasło jest za długie (najwyżej ${SHARE_PASSWORD_MAX_BYTES} bajtów).`
          : null
      : null,
    expires:
      limitTime &&
      (!expires ||
        (new Date(expires).getTime() <= now &&
          !(share?.expiresAt && toLocalInput(share.expiresAt) === expires)))
        ? 'Wybierz moment w przyszłości.'
        : null,
    views:
      limitViews && (maxViews < 1 || maxViews > SHARE_MAX_VIEWS)
        ? `Limit wejść: od 1 do ${SHARE_MAX_VIEWS}.`
        : null,
    tree:
      countSelected(selection) === 0
        ? 'Zaznacz co najmniej jeden katalog, lekcję lub rolkę.'
        : null,
  });
  const errors = validate(opened);
  const shown = (key: keyof typeof errors) => (showErrors ? errors[key] : null);

  const secret = (): ShareSecret =>
    settingPassword
      ? { action: 'set', value: password }
      : mode === 'keep'
        ? { action: 'keep' }
        : { action: 'clear' };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (Object.values(validate(clock())).some(Boolean))
      return setShowErrors(true);
    const input: ShareInput = {
      name: trimmedName,
      slug: trimmedSlug,
      password: secret(),
      expiresAt: limitTime ? new Date(expires).toISOString() : null,
      maxViews: limitViews ? maxViews : null,
      resetViews: share ? resetViews : false,
      catalogIds: [...selection.catalogs] as CatalogId[],
      topicIds: [...selection.topics] as TopicId[],
      reelIds: [...selection.reels] as ReelId[],
    };
    if (share) update(share.id, input);
    else create(input);
    closeModal(modal);
  };

  return (
    <ModalShell
      modal={modal}
      data-e2e="knowledge:share-dialog"
      title={share ? 'Edytuj link' : 'Nowy link'}
      description="Każdy z linkiem zobaczy wybrane treści bez logowania, tylko do odczytu."
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Nazwa" required>
          <ClearableInput
            type="text"
            data-e2e="knowledge:share-name"
            value={name}
            maxLength={CATALOG_NAME_MAX_LENGTH}
            autoComplete="off"
            placeholder="np. Materiały dla zespołu"
            aria-invalid={shown('name') ? true : undefined}
            aria-describedby={shown('name') ? 'share-name-error' : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          <FieldError id="share-name-error" message={shown('name')} />
        </Field>

        <Field
          label="Adres"
          hint={`${shareUrl(typeof window === 'undefined' ? '' : window.location.origin, trimmedSlug || '…')} · puste = losowy adres`}
        >
          <ClearableInput
            type="text"
            data-e2e="knowledge:share-slug"
            value={slug}
            maxLength={60}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="np. kurs-sql"
            aria-invalid={shown('slug') ? true : undefined}
            aria-describedby={shown('slug') ? 'share-slug-error' : undefined}
            onChange={(e) => setSlug(e.target.value)}
          />
          <FieldError id="share-slug-error" message={shown('slug')} />
        </Field>

        {hadPassword && mode === 'keep' ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink-soft">Hasło</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">Ustawione</span>
              <Button
                variant="ghost"
                data-e2e="knowledge:share-password-change"
                className="w-auto px-3 py-1.5"
                onClick={() => setMode('set')}
              >
                Zmień
              </Button>
              <Button
                variant="danger"
                data-e2e="knowledge:share-password-remove"
                className="w-auto px-3 py-1.5"
                onClick={() => setMode('clear')}
              >
                Usuń hasło
              </Button>
            </div>
          </div>
        ) : (
          <Field
            label={hadPassword ? 'Nowe hasło' : 'Hasło'}
            hint={
              hadPassword && mode === 'clear' && password === ''
                ? 'Hasło zostanie usunięte po zapisaniu. Wpisz nowe, by je zmienić.'
                : `Opcjonalne, co najmniej ${SHARE_PASSWORD_MIN} znaków. Zapisujemy tylko jego bezpieczny skrót.`
            }
          >
            <PasswordInput
              data-e2e="knowledge:share-password"
              value={password}
              autoComplete="new-password"
              aria-invalid={shown('password') ? true : undefined}
              aria-describedby={
                shown('password') ? 'share-password-error' : undefined
              }
              onChange={(e) => {
                setPassword(e.target.value);
                if (mode === 'keep') setMode('set');
              }}
            />
            <FieldError id="share-password-error" message={shown('password')} />
            {hadPassword ? (
              <button
                type="button"
                data-e2e="knowledge:share-password-keep"
                onClick={() => {
                  setMode('keep');
                  setPassword('');
                }}
                className="mt-1 text-xs text-ink-soft underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Zostaw obecne hasło
              </button>
            ) : null}
          </Field>
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-line p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Dostęp do wybranej daty</span>
            <Toggle
              data-e2e="knowledge:share-limit-time"
              label="Ogranicz czasowo"
              checked={limitTime}
              onChange={setLimitTime}
            />
          </div>
          {limitTime ? (
            <Field label="Wygasa" required>
              <Input
                type="datetime-local"
                data-e2e="knowledge:share-expires"
                value={expires}
                aria-invalid={shown('expires') ? true : undefined}
                aria-describedby={
                  shown('expires') ? 'share-expires-error' : undefined
                }
                onChange={(e) => setExpires(e.target.value)}
              />
              <FieldError id="share-expires-error" message={shown('expires')} />
            </Field>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Limit wejść</span>
            <Toggle
              data-e2e="knowledge:share-limit-views"
              label="Ogranicz liczbę wejść"
              checked={limitViews}
              onChange={setLimitViews}
            />
          </div>
          {limitViews ? (
            <Field
              label="Maksymalnie wejść"
              required
              hint={
                share
                  ? `Wykorzystano: ${share.viewCount}${resetViews ? ' (zostanie wyzerowane)' : ''}.`
                  : 'Każde udane otwarcie linku to jedno wejście.'
              }
            >
              <NumberInput
                integer
                data-e2e="knowledge:share-max-views"
                value={maxViews}
                onValueChange={setMaxViews}
                aria-invalid={shown('views') ? true : undefined}
                aria-describedby={
                  shown('views') ? 'share-views-error' : undefined
                }
              />
              <FieldError id="share-views-error" message={shown('views')} />
            </Field>
          ) : null}
          {share && share.viewCount > 0 ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                data-e2e="knowledge:share-reset-views"
                checked={resetViews}
                onChange={(e) => setResetViews(e.target.checked)}
                className="size-4.5"
              />
              Wyzeruj licznik wejść ({share.viewCount})
            </label>
          ) : null}
          {share?.expiresAt ? (
            <p className="text-xs text-ink-soft">
              Obecnie do {formatDate(share.expiresAt)}.
            </p>
          ) : null}
          <p className="text-xs text-ink-soft">
            Limity działają razem: link przestaje działać, gdy upłynie czas albo
            skończą się wejścia.
          </p>
        </div>

        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-ink-soft after:ml-0.5 after:text-danger after:content-['*']">
            Zawartość
          </legend>
          <ShareTreePicker
            selection={selection}
            knownReelTopics={share?.reelTopics ?? {}}
            onChange={setSelection}
          />
          <FieldError id="share-tree-error" message={shown('tree')} />
        </fieldset>

        <ModalFooter className="flex items-center gap-2">
          {share ? (
            <Button
              variant="danger"
              data-e2e="knowledge:share-delete"
              onClick={() => openModal(deleteShareModal(share.id))}
              className="w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Usuń
            </Button>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button
              variant="ghost"
              data-e2e="knowledge:share-cancel"
              onClick={() => closeModal(modal)}
              className="w-auto"
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              data-e2e="knowledge:share-save"
              className="w-auto"
            >
              {share ? 'Zapisz' : 'Dodaj'}
            </Button>
          </div>
        </ModalFooter>
      </form>
    </ModalShell>
  );
};
