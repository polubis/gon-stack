import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Repeat,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { CategoryIcon } from '@/shared/ui/icon';
import {
  Beat,
  Field,
  Frame,
  IconDot,
  Meter,
  Pill,
  Row,
  Screen,
  ScreenTitle,
  Stack,
  Tap,
} from './kit';

/* Start and Finanse scenes. Made-up data; each ends within ~4 s. */

/** Pulpit: the hero total rises, module rows fill in one by one. */
export const DashboardScene = () => (
  <Frame>
    <Screen>
      <Beat
        kind="in"
        className="rounded-2xl bg-hero px-3 py-2.5 text-on-hero shadow-card"
      >
        <p className="text-micro text-on-hero-soft">Wydano w grudniu</p>
        <p className="text-lg font-bold tabular-nums">1 284,50 zł</p>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-hero-track">
          <Beat
            kind="grow"
            at={0.5}
            className="h-full w-3/5 rounded-full bg-accent"
          />
        </div>
      </Beat>
      {[
        {
          icon: <CheckCircle2 className="h-3.5 w-3.5" />,
          name: 'Czas',
          value: '3 z 5 zadań',
        },
        {
          icon: <BookOpen className="h-3.5 w-3.5" />,
          name: 'Wiedza',
          value: '2 lekcje dziś',
        },
        {
          icon: <Wallet className="h-3.5 w-3.5" />,
          name: 'Limity',
          value: '62% budżetu',
        },
      ].map(({ icon, name, value }, index) => (
        <Beat key={name} kind="in" at={0.9 + index * 0.4}>
          <Row
            icon={<IconDot>{icon}</IconDot>}
            name={name}
            value={value}
            className="py-1.5"
          />
        </Beat>
      ))}
    </Screen>
  </Frame>
);

/** New expense: fields type in, save, the row lands on top of the list. */
export const ExpenseScene = () => (
  <Frame>
    <Stack className="w-full max-w-72">
      <Beat kind="out" at={2.6}>
        <Screen>
          <ScreenTitle>Nowy wydatek</ScreenTitle>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Sklep" typeAt={0.3}>
              Piekarnia Kłos
            </Field>
            <Field label="Kwota" typeAt={1}>
              18,40 zł
            </Field>
          </div>
          <Field label="Kategoria">
            <Beat kind="pop" at={1.6} as="span" className="flex gap-1">
              <CategoryIcon id="cart" className="h-3.5 w-3.5 text-brand" />
              Spożywcze
            </Beat>
          </Field>
          <Pill className="w-full">
            Zapisz
            <Tap at={2} />
          </Pill>
        </Screen>
      </Beat>
      <Beat kind="in" at={2.9}>
        <Screen>
          <ScreenTitle>Grudzień</ScreenTitle>
          <Beat kind="in" at={3.2} className="rounded-xl">
            <Beat kind="glow" at={3.6} className="rounded-xl">
              <Row
                icon={
                  <IconDot>
                    <CategoryIcon id="cart" className="h-3.5 w-3.5" />
                  </IconDot>
                }
                name="Piekarnia Kłos"
                value="18,40 zł"
              />
            </Beat>
          </Beat>
          <Row
            icon={
              <IconDot>
                <CategoryIcon id="car" className="h-3.5 w-3.5" />
              </IconDot>
            }
            name="Stacja paliw"
            value="210,00 zł"
          />
          <Row
            icon={
              <IconDot>
                <CategoryIcon id="home" className="h-3.5 w-3.5" />
              </IconDot>
            }
            name="Czynsz"
            value="1 450,00 zł"
          />
        </Screen>
      </Beat>
    </Stack>
  </Frame>
);

/** Recurring: switch "every month" on, the next dates line up. */
export const RecurringScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle>Wydatek cykliczny</ScreenTitle>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Nazwa">Abonament wideo</Field>
        <Field label="Kwota">43,00 zł</Field>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-line p-2 text-xs">
        <Repeat className="h-3.5 w-3.5 text-brand" />
        <span className="flex-1 font-semibold">Co miesiąc, 15. dnia</span>
        <span className="relative flex h-5 w-9 items-center justify-end rounded-full bg-brand p-0.5">
          <Beat
            kind="out"
            at={0.9}
            className="absolute inset-0 rounded-full bg-track-strong"
          />
          <Beat kind="pop" at={0.9} className="size-4 rounded-full bg-card" />
          <Tap at={0.6} />
        </span>
      </div>
      <div className="flex gap-1.5">
        {['15 sty', '15 lut', '15 mar'].map((date, index) => (
          <Beat
            key={date}
            kind="pop"
            at={1.5 + index * 0.35}
            as="span"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-accent-soft py-1 text-caption font-semibold text-ink"
          >
            <Repeat className="h-3 w-3" />
            {date}
          </Beat>
        ))}
      </div>
    </Screen>
  </Frame>
);

const ReceiptLine = ({ name, price }: { name: string; price: string }) => (
  <p className="flex justify-between gap-2">
    <span>{name}</span>
    <span>{price}</span>
  </p>
);

/** Receipt photo: shutter tap, a beam scans it, the form fills itself. */
export const ScanScene = () => (
  <Frame>
    <div className="flex w-full max-w-72 items-center gap-2">
      <div className="relative w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-card px-2 py-3 font-mono text-micro leading-relaxed shadow-card">
        <p className="text-center font-bold">PIEKARNIA</p>
        <ReceiptLine name="Chleb" price="6,90" />
        <ReceiptLine name="Bułki" price="4,50" />
        <ReceiptLine name="Sernik" price="7,00" />
        <p className="mt-1 flex justify-between border-t border-dashed border-line-strong pt-1 font-bold">
          <span>SUMA</span>
          <span>18,40</span>
        </p>
        <Beat kind="out" at={2.6} className="absolute inset-0">
          <span className="absolute inset-x-0 top-2 h-0.5 animate-scan bg-brand shadow-popover [animation-iteration-count:1] motion-reduce:hidden" />
        </Beat>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-brand" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Beat kind="in" at={1.2}>
          <Field label="Sklep">Piekarnia Kłos</Field>
        </Beat>
        <Beat kind="in" at={1.6}>
          <Field label="Kwota">18,40 zł</Field>
        </Beat>
        <Beat kind="in" at={2}>
          <Field label="Produkty">
            <Check className="h-3.5 w-3.5 text-brand" />3 pozycje
          </Field>
        </Beat>
      </div>
    </div>
    <Pill tone="ghost">
      <Camera className="h-3 w-3" /> Zrób zdjęcie
      <Tap at={0.2} />
    </Pill>
  </Frame>
);

/** Limits: bars fill up, the one close to its limit warns. */
export const LimitsScene = () => (
  <Frame>
    <Screen className="space-y-3">
      <div>
        <p className="text-caption text-ink-soft">Limit na grudzień</p>
        <p className="text-lg font-bold tabular-nums">3 000,00 zł</p>
        <Meter pct={43} at={0.3} />
      </div>
      {[
        {
          id: 'cart' as const,
          name: 'Spożywcze',
          value: '342 / 400 zł',
          pct: 86,
        },
        {
          id: 'car' as const,
          name: 'Transport',
          value: '90 / 300 zł',
          pct: 30,
        },
      ].map(({ id, name, value, pct }, index) => (
        <div key={name} className="space-y-1">
          <div className="flex items-center gap-2 text-xs">
            <IconDot className="size-6">
              <CategoryIcon id={id} className="h-3.5 w-3.5" />
            </IconDot>
            <span className="flex-1 font-semibold">{name}</span>
            <span className="text-ink-soft tabular-nums">{value}</span>
          </div>
          <Meter
            pct={pct}
            at={0.8 + index * 0.4}
            tone={pct > 80 ? 'warn' : 'brand'}
          />
        </div>
      ))}
      <Beat
        kind="pop"
        at={2.2}
        className="flex items-center gap-1.5 rounded-lg bg-accent-soft px-2 py-1 text-caption font-semibold text-ink"
      >
        <TriangleAlert className="h-3.5 w-3.5" />
        Spożywcze: wykorzystano 86% limitu
      </Beat>
    </Screen>
  </Frame>
);

/** Report: category bars rise, the biggest one gets its total. */
export const ReportScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle aside={<Pill tone="ghost">Grudzień</Pill>}>
        Raport
      </ScreenTitle>
      <div className="flex h-24 items-end gap-2 border-b border-line px-1">
        {[
          { name: 'Dom', pct: 'h-full' },
          { name: 'Jedzenie', pct: 'h-3/5' },
          { name: 'Auto', pct: 'h-2/5' },
          { name: 'Rozrywka', pct: 'h-1/4' },
          { name: 'Inne', pct: 'h-1/6' },
        ].map(({ name, pct }, index) => (
          <Beat
            key={name}
            kind="rise"
            at={0.3 + index * 0.25}
            className={`${pct} flex-1 rounded-t-lg ${index === 0 ? 'bg-brand' : 'bg-track-strong'}`}
          />
        ))}
      </div>
      <Beat kind="in" at={1.9}>
        <Row
          icon={
            <IconDot>
              <CategoryIcon id="home" className="h-3.5 w-3.5" />
            </IconDot>
          }
          name="Dom: największy wydatek"
          value="1 450 zł"
        />
      </Beat>
    </Screen>
  </Frame>
);

/** Export: pick CSV, tap download, the file is ready. */
export const ExportScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle>Eksport danych</ScreenTitle>
      <div className="grid grid-cols-2 gap-2">
        <span className="relative flex items-center justify-center gap-1 rounded-xl border border-brand p-2 text-xs font-semibold ring-2 ring-brand">
          <FileText className="h-3.5 w-3.5" /> CSV
          <Tap at={0.3} />
        </span>
        <span className="flex items-center justify-center gap-1 rounded-xl border border-line p-2 text-xs font-semibold text-ink-soft">
          <FileText className="h-3.5 w-3.5" /> PDF
        </span>
      </div>
      <Pill className="w-full">
        <Download className="h-3 w-3" /> Pobierz
        <Tap at={1.1} />
      </Pill>
      <Beat kind="in" at={1.5} className="space-y-1">
        <Meter pct={100} at={1.6} />
      </Beat>
      <Beat kind="pop" at={2.6}>
        <Row
          icon={
            <IconDot className="bg-accent text-on-accent">
              <Check className="h-3.5 w-3.5" />
            </IconDot>
          }
          name="parka-wydatki-2026.csv"
          value="48 KB"
        />
      </Beat>
    </Screen>
  </Frame>
);
