import { cn } from '@repo/react-kit/cn';
import { ImagePlus, LocateFixed, Plus, Smartphone } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  DEVICE_AVATARS,
  DEVICE_AVATAR_IDS,
} from '@/shared/device/domain/avatars';
import {
  deviceAutoName,
  deviceDetailsLine,
  deviceLabel,
  deviceShortId,
} from '@/shared/device/domain/label';
import type { Device } from '@/shared/device/domain/models';
import { currentDeviceId } from '@/shared/device/integration/current-device';
import { DeviceAvatar } from '@/shared/device/presentation/device-avatar';
import { DeviceBubble } from '@/shared/device/presentation/device-bubble';
import { DeviceIcon } from '@/shared/device/presentation/device-icon';
import { ClearableInput } from '@/shared/ui/clearable';
import { useImageEditor } from '@/shared/image-editor/presentation/use-image-editor';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card } from '@/shared/ui/layout';
import { APP_ROUTER } from '@/shared/router/routes';

type Patch = Partial<Pick<Device, 'avatar' | 'customName'>>;

type Props = {
  devices: Device[];
  /** Ids of devices whose photo is being uploaded. */
  uploadingIds: string[];
  onChange: (id: Device['id'], patch: Patch) => void;
  onPhoto: (id: Device['id'], file: File) => void;
};

const HIGHLIGHT_MS = 3000;
const ZWSP = '​';

const OPTION =
  'grid h-9 w-9 place-items-center rounded-full border transition-colors';

const subscribeNever = () => () => {};

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';

/** Optional own name; saved on Enter or when the field loses focus. */
const NameField = ({
  device,
  onCommit,
}: {
  device: Device;
  onCommit: (name: string | null) => void;
}) => {
  const [draft, setDraft] = useState(device.customName ?? '');
  const [seen, setSeen] = useState(device.customName);
  // Follow the saved name (reload, rollback) without an effect.
  if (seen !== device.customName) {
    setSeen(device.customName);
    setDraft(device.customName ?? '');
  }

  const commit = () => {
    const next = draft.trim() || null;
    if (next !== (device.customName || null)) onCommit(next);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <ClearableInput
        value={draft}
        maxLength={40}
        aria-label={`Nazwa urządzenia ${deviceAutoName(device)}`}
        placeholder={deviceAutoName(device)}
        data-e2e={`settings:device-name:${device.id}`}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
      />
    </form>
  );
};

/** Own photo of the device; the only way to set it is to upload a file. */
const PhotoField = ({
  device,
  uploading,
  onPick,
}: {
  device: Device;
  uploading: boolean;
  onPick: (file: File) => void;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const { select, editor } = useImageEditor(`device:${device.id}`, onPick);
  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        data-e2e={`settings:device-photo-input:${device.id}`}
        aria-label={`Wybierz zdjęcie urządzenia ${deviceLabel(device)}`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) select(file);
        }}
      />
      <Button
        variant="ghost"
        className="w-auto px-3 py-1.5"
        data-e2e={`settings:device-photo-change:${device.id}`}
        disabled={uploading}
        onClick={() => input.current?.click()}
      >
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
        {uploading
          ? 'Przesyłanie…'
          : device.photo
            ? 'Zmień zdjęcie urządzenia'
            : 'Dodaj zdjęcie'}
      </Button>
      {editor}
    </div>
  );
};

const DeviceRow = ({
  device,
  isCurrent,
  highlighted,
  uploading,
  rowRef,
  onChange,
  onPhoto,
}: {
  device: Device;
  isCurrent: boolean;
  highlighted: boolean;
  uploading: boolean;
  rowRef: (el: HTMLLIElement | null) => void;
  onChange: (patch: Patch) => void;
  onPhoto: (file: File) => void;
}) => {
  const secondary = deviceDetailsLine(device);
  return (
    <li
      ref={rowRef}
      tabIndex={-1}
      data-e2e={`settings:device:${device.id}`}
      data-highlighted={highlighted || undefined}
      className={cn(
        'space-y-2 rounded-xl px-2 py-3',
        highlighted &&
          'animate-device-pulse bg-brand-soft ring-2 ring-brand motion-reduce:animate-none',
      )}
    >
      <div className="flex items-center gap-3">
        <DeviceBubble
          device={device}
          data-e2e={`settings:device-bubble:${device.id}`}
          className="h-10 w-10"
          iconClassName="h-5 w-5"
        />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <span className="truncate">{deviceLabel(device)}</span>
            {isCurrent ? (
              <span
                data-e2e={`settings:device-this:${device.id}`}
                className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-caption font-semibold text-brand-dark"
              >
                To urządzenie
              </span>
            ) : null}
          </p>
          <p className="truncate text-xs text-ink-soft">
            {deviceShortId(device.id)}
            {secondary ? ` · ${secondary}` : ''}
          </p>
        </div>
      </div>
      <NameField
        device={device}
        onCommit={(customName) => onChange({ customName })}
      />
      <PhotoField device={device} uploading={uploading} onPick={onPhoto} />
      <div
        role="radiogroup"
        aria-label={`Awatar urządzenia ${deviceLabel(device)}`}
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="radio"
          aria-checked={device.avatar === null}
          data-e2e={`settings:device-avatar:${device.id}:default`}
          aria-label="Domyślna ikona"
          title="Domyślna ikona"
          className={cn(
            OPTION,
            device.avatar === null
              ? 'border-brand bg-brand text-on-brand'
              : 'border-line text-ink-soft hover:bg-hover-soft',
          )}
          onClick={() => onChange({ avatar: null })}
        >
          <DeviceIcon type={device.type} className="h-4 w-4" />
        </button>
        {DEVICE_AVATAR_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={device.avatar === id}
            data-e2e={`settings:device-avatar:${device.id}:${id}`}
            aria-label={DEVICE_AVATARS[id]}
            title={DEVICE_AVATARS[id]}
            className={cn(
              OPTION,
              device.avatar === id
                ? 'border-brand bg-brand text-on-brand'
                : 'border-line text-ink-soft hover:bg-hover-soft',
            )}
            onClick={() => onChange({ avatar: id })}
          >
            <DeviceAvatar avatar={id} type={device.type} className="h-4 w-4" />
          </button>
        ))}
      </div>
    </li>
  );
};

/** Recognise each device (color, model, id), name it, pick its picture. */
export const DevicesCard = ({
  devices,
  uploadingIds,
  onChange,
  onPhoto,
}: Props) => {
  // Browser-only value: unknown while rendering on the server.
  const currentId = useSyncExternalStore(
    subscribeNever,
    currentDeviceId,
    () => null,
  );
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const rows = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => {
    if (!highlighted) return;
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlighted]);

  const current = devices.find((d) => d.id === currentId);

  const identify = () => {
    if (!current) return;
    const row = rows.current.get(current.id);
    row?.scrollIntoView?.({ block: 'center', behavior: scrollBehavior() });
    row?.focus({ preventScroll: true });
    setHighlighted(current.id);
    // Alternating invisible suffix makes a repeat press announce again.
    setAnnouncement(
      (previous) =>
        `To urządzenie: ${deviceLabel(current)}, ${deviceShortId(current.id)}` +
        (previous.endsWith(ZWSP) ? '' : ZWSP),
    );
  };

  return (
    <Card
      as="section"
      className="space-y-3 lg:col-span-2"
      data-e2e="settings:devices"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Urządzenia</h2>
        {devices.length > 0 ? (
          <Button
            variant="ghost"
            className="w-auto px-3 py-1.5"
            data-e2e="settings:identify-device"
            disabled={!current}
            onClick={identify}
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            Rozpoznaj to urządzenie
          </Button>
        ) : null}
      </div>
      <p
        role="status"
        className="sr-only"
        data-e2e="settings:device-announcement"
      >
        {announcement}
      </p>
      {devices.length === 0 ? (
        <EmptyState
          variant="card"
          icon={Smartphone}
          title="Brak urządzeń"
          description="Urządzenia pojawią się tu po dodaniu pierwszego wydatku."
          data-e2e="settings:devices-empty"
          action={
            <Button
              href={APP_ROUTER.newExpense()}
              data-e2e="settings:devices-empty-new-expense"
              className="w-auto px-3 py-1.5"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Dodaj wydatek
            </Button>
          }
        />
      ) : (
        <>
          {!current ? (
            <p className="text-xs text-ink-soft">
              Dodaj wydatek na tym urządzeniu, aby je tu rozpoznać.
            </p>
          ) : null}
          <ul className="divide-y divide-line">
            {devices.map((device) => (
              <DeviceRow
                key={device.id}
                device={device}
                isCurrent={device.id === currentId}
                highlighted={device.id === highlighted}
                uploading={uploadingIds.includes(device.id)}
                rowRef={(el) => {
                  if (el) rows.current.set(device.id, el);
                  else rows.current.delete(device.id);
                }}
                onChange={(patch) => onChange(device.id, patch)}
                onPhoto={(file) => onPhoto(device.id, file)}
              />
            ))}
          </ul>
        </>
      )}
    </Card>
  );
};
