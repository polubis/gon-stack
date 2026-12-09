import type { ReactNode } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  Circle,
  Pencil,
  Upload,
  Wallet,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { Card } from '@/shared/ui/layout';
import { ProgressBar } from '@/shared/ui/controls';
import { CategoryIcon } from '@/shared/ui/icon';

/*
 * Miniatures of the real screens, built from the same UI pieces
 * and tokens (Card, ProgressBar, CategoryIcon), so the tour never promises
 * a feature the app does not have. Static sample data.
 */

const Frame = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      'relative flex h-60 w-full items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface px-3 text-left md:h-64',
      className,
    )}
  >
    {children}
  </div>
);

const ReceiptLine = ({ name, price }: { name: string; price: string }) => (
  <p className="flex justify-between gap-2">
    <span>{name}</span>
    <span>{price}</span>
  </p>
);

const ReadField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div>
    <p className="text-micro text-ink-soft">{label}</p>
    <div className="mt-0.5 flex items-center gap-1 rounded-lg border border-line-strong bg-card px-2 py-1 text-xs font-medium whitespace-nowrap">
      {children}
    </div>
  </div>
);

/** New expense: upload or photo, the receipt is read into the form. */
export const ScanIllustration = () => (
  <Frame className="flex-col gap-3">
    <div className="flex w-full max-w-72 items-center gap-2">
      <div className="relative w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-card px-2 py-3 font-mono text-micro leading-relaxed shadow-card">
        <p className="text-center font-bold">BIEDRONKA</p>
        <ReceiptLine name="Chleb" price="4,99" />
        <ReceiptLine name="Mleko" price="3,49" />
        <ReceiptLine name="Ser" price="12,90" />
        <ReceiptLine name="Kawa" price="21,12" />
        <p className="mt-1 flex justify-between border-t border-dashed border-line-strong pt-1 font-bold">
          <span>SUMA</span>
          <span>42,50</span>
        </p>
        <span className="absolute inset-x-0 top-2 h-0.5 animate-scan bg-brand shadow-popover motion-reduce:animate-none" />
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-brand" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <ReadField label="Sklep">Biedronka</ReadField>
        <ReadField label="Kwota">42,50 zł</ReadField>
        <ReadField label="Kategoria">
          <CategoryIcon id="cart" className="h-3.5 w-3.5 text-brand" />
          Spożywcze
        </ReadField>
      </div>
    </div>
    <div className="flex gap-2 text-caption font-semibold">
      <span className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-card px-2 py-1">
        <Upload className="h-3 w-3" /> Wgraj z pliku
      </span>
      <span className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-card px-2 py-1">
        <Camera className="h-3 w-3" /> Zrób zdjęcie
      </span>
    </div>
  </Frame>
);

/** Finance "Limity": monthly limit and a per-category one. */
export const LimitsIllustration = () => (
  <Frame>
    <Card className="w-full max-w-72 space-y-3 shadow-popover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-caption text-ink-soft">Limit na miesiąc</p>
          <p className="text-xl font-bold tabular-nums">2000,00 zł</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-line-strong px-2 py-1 text-caption font-semibold text-brand-dark">
          <Pencil className="h-3 w-3" /> Zmień
        </span>
      </div>
      <div className="space-y-1">
        <ProgressBar pct={26} label="Wykorzystano 26% limitu" />
        <p className="text-micro text-ink-soft">528,38 zł · 26%</p>
      </div>
      <div className="space-y-1.5 rounded-xl border border-line p-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-brand">
            <CategoryIcon id="cart" className="h-3.5 w-3.5" />
          </span>
          <span className="flex-1 font-semibold">Spożywcze</span>
          <span className="tabular-nums text-ink-soft">244 / 400 zł</span>
        </div>
        <ProgressBar pct={61} label="Wykorzystano 61% limitu" />
      </div>
    </Card>
  </Frame>
);

const ModuleRow = ({
  icon,
  name,
  children,
}: {
  icon: ReactNode;
  name: string;
  children: ReactNode;
}) => (
  <div className="flex items-center gap-2 rounded-xl border border-line p-2 text-xs">
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
      {icon}
    </span>
    <span className="flex-1 font-semibold">{name}</span>
    <span className="text-ink-soft tabular-nums">{children}</span>
  </div>
);

/** Dashboard: one glance at finance, time and knowledge. */
export const DashboardIllustration = () => (
  <Frame>
    <Card className="w-full max-w-72 space-y-2 shadow-popover">
      <p className="text-caption text-ink-soft">Pulpit</p>
      <ModuleRow icon={<Wallet className="h-3.5 w-3.5" />} name="Finanse">
        528,38 zł
      </ModuleRow>
      <ModuleRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} name="Czas">
        3 / 5 zadań
      </ModuleRow>
      <ModuleRow icon={<BookOpen className="h-3.5 w-3.5" />} name="Wiedza">
        2 lekcje
      </ModuleRow>
      <ModuleRow icon={<Bell className="h-3.5 w-3.5" />} name="Powiadomienia">
        1 nowe
      </ModuleRow>
    </Card>
  </Frame>
);

const TaskLine = ({ title, done }: { title: string; done?: boolean }) => (
  <li className="flex items-center gap-2 text-xs">
    {done ? (
      <CheckCircle2 className="h-4 w-4 text-brand" />
    ) : (
      <Circle className="h-4 w-4 text-ink-soft" />
    )}
    <span className={cn('flex-1', done && 'text-ink-soft line-through')}>
      {title}
    </span>
  </li>
);

/** Time: tasks planned on a day, with a done state. */
export const TimeIllustration = () => (
  <Frame>
    <Card className="w-full max-w-72 space-y-3 shadow-popover">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Dziś</p>
        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-caption font-semibold text-brand-dark">
          Dzień · Tydzień · Miesiąc
        </span>
      </div>
      <ul className="space-y-2">
        <TaskLine title="Plan tygodnia" done />
        <TaskLine title="Zakupy" done />
        <TaskLine title="Rozmowa z klientem" />
        <TaskLine title="Przegląd budżetu" />
      </ul>
    </Card>
  </Frame>
);

/** Knowledge: catalogs of topics with progress. */
export const KnowledgeIllustration = () => (
  <Frame>
    <Card className="w-full max-w-72 space-y-3 shadow-popover">
      {[
        { name: 'Programowanie', pct: 70 },
        { name: 'Finanse osobiste', pct: 35 },
      ].map(({ name, pct }) => (
        <div key={name} className="space-y-1">
          <p className="flex items-center gap-2 text-xs font-semibold">
            <BookOpen className="h-3.5 w-3.5 text-brand" />
            {name}
          </p>
          <ProgressBar pct={pct} label={`Postęp ${pct}%`} />
        </div>
      ))}
    </Card>
  </Frame>
);

/** Notifications of limits and receipts, plus access for AI assistants. */
export const AlertsIllustration = () => (
  <Frame className="flex-col gap-2">
    <div className="flex w-full max-w-72 items-center gap-2 rounded-xl border border-line bg-card p-3 text-xs shadow-card">
      <Bell className="h-4 w-4 shrink-0 text-brand" />
      <span className="flex-1 font-semibold">Zbliżasz się do limitu</span>
      <span className="text-ink-soft">teraz</span>
    </div>
    <div className="flex w-full max-w-72 items-center gap-2 rounded-xl border border-line bg-card p-3 text-xs shadow-card">
      <Bot className="h-4 w-4 shrink-0 text-brand" />
      <span className="flex-1 font-semibold">Asystent AI ma dostęp</span>
      <Pencil className="h-3 w-3 text-ink-soft" />
    </div>
  </Frame>
);
