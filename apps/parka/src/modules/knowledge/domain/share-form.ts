import {
  SHARE_MAX_VIEWS,
  SHARE_PASSWORD_MAX_BYTES,
  SHARE_PASSWORD_MIN,
  SHARE_SLUG_PATTERN,
} from '@schemas/knowledge-shares';

/** What the share form holds, as far as its rules need to know. */
export type ShareForm = {
  name: string;
  slug: string;
  /** A password is being set (typed, or asked for) rather than kept or cleared. */
  settingPassword: boolean;
  password: string;
  limitTime: boolean;
  /** `datetime-local` value of the time limit. */
  expires: string;
  /** Time limit the edited link already has, as a `datetime-local` value. */
  savedExpires: string | null;
  limitViews: boolean;
  maxViews: number;
  picked: number;
};

export type ShareErrors = Record<
  'name' | 'slug' | 'password' | 'expires' | 'views' | 'tree',
  string | null
>;

const pad = (n: number): string => String(n).padStart(2, '0');

/** `datetime-local` value (`YYYY-MM-DDTHH:mm`, local time) of an ISO time. */
export const toLocalInput = (iso: string): string => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Default time limit: noon of the next day. */
export const tomorrowNoon = (now: number): string => {
  const date = new Date(now);
  date.setDate(date.getDate() + 1);
  date.setHours(12, 0, 0, 0);
  return toLocalInput(date.toISOString());
};

export const byteLength = (value: string): number =>
  new TextEncoder().encode(value).length;

/** What is wrong with the form at `now`; `null` = fine. A time limit the link already had stays valid. */
export const validateShare = (form: ShareForm, now: number): ShareErrors => ({
  name: form.name ? null : 'Podaj nazwę linku.',
  slug:
    form.slug && !SHARE_SLUG_PATTERN.test(form.slug)
      ? 'Adres: 3-60 znaków, małe litery, cyfry i myślniki (nie na brzegach).'
      : null,
  password: form.settingPassword
    ? form.password.length < SHARE_PASSWORD_MIN
      ? `Hasło ma mieć co najmniej ${SHARE_PASSWORD_MIN} znaków.`
      : byteLength(form.password) > SHARE_PASSWORD_MAX_BYTES
        ? `Hasło jest za długie (najwyżej ${SHARE_PASSWORD_MAX_BYTES} bajtów).`
        : null
    : null,
  expires:
    form.limitTime &&
    (!form.expires ||
      (new Date(form.expires).getTime() <= now &&
        form.savedExpires !== form.expires))
      ? 'Wybierz moment w przyszłości.'
      : null,
  views:
    form.limitViews && (form.maxViews < 1 || form.maxViews > SHARE_MAX_VIEWS)
      ? `Limit wejść: od 1 do ${SHARE_MAX_VIEWS}.`
      : null,
  tree:
    form.picked === 0
      ? 'Zaznacz co najmniej jeden katalog, lekcję lub rolkę.'
      : null,
});

export const hasErrors = (errors: ShareErrors): boolean =>
  Object.values(errors).some(Boolean);
