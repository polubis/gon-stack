import { Toggle } from '@/shared/ui/controls';
import { Card } from '@/shared/ui/layout';
import { SOUND_KINDS } from '../configuration/constraints';
import { previewEffect } from '../integration/play';
import { useSoundPrefs } from './use-sound-prefs';

/** Settings section for sound effects: master, per-kind and dictation switches. */
export const SoundCard = () => {
  const { prefs, setEnabled, setKind, setDuringDictation } = useSoundPrefs();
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
            </span>
            <Toggle
              checked={prefs.kinds[kind]}
              disabled={!prefs.enabled}
              onChange={(on) => {
                setKind(kind, on);
                if (on) previewEffect(kind);
              }}
              label={label}
              data-e2e={`settings:sound:${kind}`}
            />
          </li>
        ))}
        <li className="flex items-center justify-between py-2 text-sm">
          <span>Dźwięki podczas dyktowania głosowego</span>
          <Toggle
            checked={prefs.duringDictation}
            disabled={!prefs.enabled}
            onChange={setDuringDictation}
            label="Dźwięki podczas dyktowania głosowego"
            data-e2e="settings:sound:dictation"
          />
        </li>
      </ul>
    </Card>
  );
};
