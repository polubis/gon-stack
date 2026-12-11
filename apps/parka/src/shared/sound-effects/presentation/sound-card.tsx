import { useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  closeModal,
  openModal,
  useModalStack,
} from '@/shared/router/modal-stack';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Skeleton } from '@/shared/ui/skeleton';
import { Toast, type ToastNotice } from '@/shared/ui/toast';
import { Toggle } from '@/shared/ui/controls';
import { Card } from '@/shared/ui/layout';
import {
  MAX_CUSTOM_SOUND_BYTES,
  SOUND_KINDS,
} from '../configuration/constraints';
import type { CustomSoundError, SoundKind } from '../domain/models';
import {
  clearCustomSound,
  CustomSoundFailure,
  setCustomSound,
} from '../integration/custom-sounds';
import { previewEffect } from '../integration/play';
import { CustomSoundControls } from './custom-sound-controls';
import { useCustomSounds } from './use-custom-sounds';
import { useSoundPrefs } from './use-sound-prefs';

const DELETE_MODAL = 'sound-delete:';

const KB = 1024;
const sizeLabel = (bytes: number) =>
  `${Math.max(1, Math.round(bytes / KB))} KB`;

const ERRORS: Record<CustomSoundError, { title: string; description: string }> =
  {
    type: {
      title: 'Nieobsługiwany plik',
      description: 'Wybierz plik w formacie mp3, mp4 lub m4a.',
    },
    size: {
      title: 'Plik jest za duży',
      description: `Dźwięk może mieć najwyżej ${MAX_CUSTOM_SOUND_BYTES / KB} KB.`,
    },
    empty: { title: 'Plik jest pusty', description: 'Wybierz inny plik.' },
    decode: {
      title: 'Nie można odczytać dźwięku',
      description: 'Plik jest uszkodzony albo nie zawiera ścieżki audio.',
    },
    storage: {
      title: 'Nie udało się zapisać dźwięku',
      description: 'Przeglądarka nie zapisała pliku. Spróbuj ponownie.',
    },
  };

/** Settings section for sound effects: master, per-kind and dictation switches. */
export const SoundCard = () => {
  const { prefs, setEnabled, setKind, setDuringDictation } = useSoundPrefs();
  const custom = useCustomSounds();
  const stack = useModalStack();
  const [notice, setNotice] = useState<(ToastNotice & { id: number }) | null>(
    null,
  );
  const nextId = useRef(0);

  const fail = (code: CustomSoundError, retry?: () => void) =>
    setNotice({
      id: ++nextId.current,
      tone: 'error',
      ...ERRORS[code],
      code: `SOUND_${code.toUpperCase()}`,
      // Retrying the same invalid file cannot work: only a failed save can.
      retry: code === 'storage' ? retry : undefined,
    });

  const run = async (act: () => Promise<void>, retry?: () => void) => {
    try {
      await act();
    } catch (error) {
      fail(error instanceof CustomSoundFailure ? error.code : 'storage', retry);
      return false;
    }
    return true;
  };

  const upload = async (kind: SoundKind, file: File) => {
    const retry = () => void upload(kind, file);
    if (await run(() => setCustomSound(kind, file), retry)) previewEffect(kind);
  };

  const remove = (kind: SoundKind) =>
    run(
      () => clearCustomSound(kind),
      () => void remove(kind),
    );

  const deleting = stack
    .filter((id) => id.startsWith(DELETE_MODAL))
    .map((id) => ({ id, kind: id.slice(DELETE_MODAL.length) as SoundKind }))
    .filter(({ kind }) => SOUND_KINDS.some((k) => k.kind === kind));

  return (
    <Card as="section" className="space-y-2" data-e2e="settings:sounds">
      <h2 className="text-base font-semibold">Dźwięki</h2>
      <ul className="divide-y divide-line">
        <li className="flex items-center justify-between py-2 text-sm">
          <span>Wszystkie efekty dźwiękowe</span>
          <Toggle
            checked={prefs.enabled}
            onChange={setEnabled}
            label="Wszystkie efekty dźwiękowe"
            data-e2e="settings:sound:all"
          />
        </li>
        {SOUND_KINDS.map(({ kind, label, hint }) => (
          <li
            key={kind}
            className="flex items-center justify-between gap-3 py-2 text-sm"
          >
            <span className="flex flex-col">
              <span>{label}</span>
              <span className="text-xs text-ink-soft">{hint}</span>
              {!custom.ready ? (
                <Skeleton className="mt-1 h-3 w-32" />
              ) : custom.sounds[kind] ? (
                <span
                  className="break-all text-xs text-brand"
                  data-e2e={`settings:sound-name:${kind}`}
                >
                  Własny dźwięk: {custom.sounds[kind].name} (
                  {sizeLabel(custom.sounds[kind].size)})
                </span>
              ) : null}
            </span>
            <span className="flex items-center gap-2">
              <CustomSoundControls
                kind={kind}
                label={label}
                sound={custom.sounds[kind]}
                onPick={(file) => void upload(kind, file)}
                onRemove={() => openModal(`${DELETE_MODAL}${kind}`)}
              />
              <button
                type="button"
                onClick={() => previewEffect(kind)}
                aria-label={`Odtwórz dźwięk: ${label}`}
                title="Odtwórz dźwięk"
                className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                data-e2e={`settings:sound-play:${kind}`}
              >
                <Volume2 aria-hidden className="size-4" />
              </button>
              <Toggle
                checked={prefs.kinds[kind]}
                disabled={!prefs.enabled}
                onChange={(on) => setKind(kind, on)}
                label={label}
                data-e2e={`settings:sound:${kind}`}
              />
            </span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 py-2 text-sm">
          <span>Dźwięki podczas dyktowania głosowego</span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => previewEffect('create')}
              aria-label="Odtwórz dźwięk: Dźwięki podczas dyktowania głosowego"
              title="Odtwórz dźwięk"
              className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              data-e2e="settings:sound-play:dictation"
            >
              <Volume2 aria-hidden className="size-4" />
            </button>
            <Toggle
              checked={prefs.duringDictation}
              disabled={!prefs.enabled}
              onChange={setDuringDictation}
              label="Dźwięki podczas dyktowania głosowego"
              data-e2e="settings:sound:dictation"
            />
          </span>
        </li>
      </ul>
      {deleting.map(({ id, kind }) => (
        <ConfirmDialog
          key={id}
          modal={id}
          title="Usunąć własny dźwięk?"
          description="Plik zostanie usunięty, a w jego miejsce zostanie użyty domyślny dźwięk."
          confirmLabel="Usuń"
          dialogE2e="settings:sound-confirm-dialog"
          confirmE2e="settings:sound-confirm"
          onClose={() => closeModal(id)}
          onConfirm={() => {
            closeModal(id);
            void remove(kind);
          }}
        />
      ))}
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="settings:sound-toast"
          notice={notice}
          onClose={() => setNotice(null)}
        />
      ) : null}
    </Card>
  );
};
