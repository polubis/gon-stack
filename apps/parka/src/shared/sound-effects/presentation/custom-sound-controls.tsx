import { useRef } from 'react';
import { Trash2, Upload } from 'lucide-react';
import type { E2eId } from '@/__e2e__/selectors';
import { CUSTOM_SOUND_ACCEPT } from '../configuration/constraints';
import type { CustomSound, SoundKind } from '../domain/models';

type Props = {
  kind: SoundKind;
  label: string;
  sound: CustomSound | undefined;
  onPick: (file: File) => void;
  onRemove: () => void;
};

const BUTTON =
  'grid size-9 place-items-center rounded-full text-ink-soft hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** Upload (or replace) and remove buttons for one effect's custom sound. */
export const CustomSoundControls = ({
  kind,
  label,
  sound,
  onPick,
  onRemove,
}: Props) => {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={CUSTOM_SOUND_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label={`Plik dźwięku: ${label}`}
        data-e2e={`settings:sound-file:${kind}` satisfies E2eId}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onPick(file);
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={`${sound ? 'Zmień własny dźwięk' : 'Wgraj własny dźwięk'}: ${label}`}
        title={sound ? 'Zmień własny dźwięk' : 'Wgraj własny dźwięk'}
        className={BUTTON}
        data-e2e={`settings:sound-upload:${kind}` satisfies E2eId}
      >
        <Upload aria-hidden className="size-4" />
      </button>
      {sound ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Usuń własny dźwięk: ${label}`}
          title="Usuń własny dźwięk"
          className={`${BUTTON} hover:text-danger`}
          data-e2e={`settings:sound-remove:${kind}` satisfies E2eId}
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      ) : null}
    </>
  );
};
