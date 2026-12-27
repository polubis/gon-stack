import {
  Bell,
  Bot,
  Check,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  Beat,
  Field,
  Frame,
  IconDot,
  Pill,
  Row,
  Screen,
  ScreenTitle,
  Tap,
} from './kit';

/* Konto scenes. Made-up data; each ends within ~4 s. */

/** Notifications: changes drop in; one opens to show what changed. */
export const NotificationsScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle
        aside={
          <span className="relative">
            <Bell className="h-4 w-4 text-brand" />
            <Beat
              kind="pop"
              at={0.3}
              as="span"
              className="absolute -top-1 -right-1 grid size-3.5 place-items-center rounded-full bg-danger-strong text-micro font-bold text-on-brand"
            >
              2
            </Beat>
          </span>
        }
      >
        Powiadomienia
      </ScreenTitle>
      {[
        { name: 'Zmieniono wydatek: Piekarnia', when: 'teraz' },
        { name: 'Asystent AI dodał zadanie', when: '5 min' },
      ].map(({ name, when }, index) => (
        <Beat key={name} kind="in" at={0.5 + index * 0.5}>
          <Row
            icon={
              <IconDot>
                <Bell className="h-3.5 w-3.5" />
              </IconDot>
            }
            name={name}
            value={when}
          />
        </Beat>
      ))}
      <Beat
        kind="in"
        at={1.9}
        className="space-y-0.5 rounded-xl bg-brand-softer p-2 text-xs"
      >
        <p>
          Kwota: <span className="text-danger line-through">16,40 zł</span>{' '}
          <span className="font-semibold">18,40 zł</span>
        </p>
        <p className="text-micro text-ink-soft">Podgląd zmian w wydatku</p>
      </Beat>
    </Screen>
  </Frame>
);

/** AI assistants: name a token, create it, the assistant gets access. */
export const AssistantsScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle aside={<Bot className="h-4 w-4 text-brand" />}>
        Asystenci AI
      </ScreenTitle>
      <Field label="Nazwa tokenu" typeAt={0.2}>
        Mój asystent
      </Field>
      <Pill className="w-full">
        <KeyRound className="h-3 w-3" /> Utwórz token
        <Tap at={1.2} />
      </Pill>
      <Beat kind="pop" at={1.7}>
        <Row
          icon={
            <IconDot className="bg-accent text-on-accent">
              <Check className="h-3.5 w-3.5" />
            </IconDot>
          }
          name="Mój asystent"
          value="pk_••••3f9a"
        />
      </Beat>
      <Beat
        kind="in"
        at={2.3}
        className="flex flex-wrap gap-1 text-micro font-semibold"
      >
        {['Zadania', 'Wydatki', 'Wiedza'].map((scope) => (
          <span key={scope} className="rounded-full bg-brand-soft px-2 py-0.5">
            {scope}
          </span>
        ))}
      </Beat>
    </Screen>
  </Frame>
);

/** Privacy: the promises about your data check in one by one. */
export const PrivacyScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle aside={<ShieldCheck className="h-4 w-4 text-brand" />}>
        Twoje dane
      </ScreenTitle>
      {[
        {
          icon: <MapPin className="h-3.5 w-3.5" />,
          text: 'Przechowywane w UE',
        },
        { icon: <Lock className="h-3.5 w-3.5" />, text: 'Szyfrowane' },
        {
          icon: <Trash2 className="h-3.5 w-3.5" />,
          text: 'Usuniesz je w każdej chwili',
        },
      ].map(({ icon, text }, index) => (
        <Beat key={text} kind="in" at={0.3 + index * 0.5}>
          <Row
            icon={<IconDot>{icon}</IconDot>}
            name={text}
            value={
              <Beat kind="pop" at={0.6 + index * 0.5} as="span">
                <Check className="h-3.5 w-3.5 text-brand" />
              </Beat>
            }
          />
        </Beat>
      ))}
      <Pill tone="ghost" className="w-full">
        RODO / Prywatność
      </Pill>
    </Screen>
  </Frame>
);
