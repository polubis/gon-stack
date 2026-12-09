import type {
  WalkthroughStep,
  WalkthroughStepId,
} from '@/shared/walkthrough/domain/models';
import {
  AlertsIllustration,
  DashboardIllustration,
  KnowledgeIllustration,
  LimitsIllustration,
  ScanIllustration,
  TimeIllustration,
} from './illustrations';

export const STEPS: WalkthroughStep[] = [
  {
    id: 1 as WalkthroughStepId,
    illustration: DashboardIllustration,
    title: 'Witaj w Parce',
    body: 'Finanse, czas i wiedza w jednym miejscu. Pulpit pokazuje najważniejsze z każdego modułu.',
    cta: 'Pokaż więcej',
  },
  {
    id: 2 as WalkthroughStepId,
    illustration: ScanIllustration,
    title: 'Finanse: wydatki i paragony',
    body: 'Zapisuj wydatki, także cykliczne, albo wgraj zdjęcie paragonu. Resztę odczytamy za Ciebie.',
    cta: 'Dalej',
  },
  {
    id: 3 as WalkthroughStepId,
    illustration: LimitsIllustration,
    title: 'Finanse: limity i raporty',
    body: 'Pilnuj budżetu dzięki limitom, sprawdzaj podział na kategorie i pobieraj raporty.',
    cta: 'Dalej',
  },
  {
    id: 4 as WalkthroughStepId,
    illustration: TimeIllustration,
    title: 'Czas: zadania i plan',
    body: 'Planuj zadania na dzień, tydzień lub miesiąc i odhaczaj to, co zrobione.',
    cta: 'Dalej',
  },
  {
    id: 5 as WalkthroughStepId,
    illustration: KnowledgeIllustration,
    title: 'Wiedza: nauka krok po kroku',
    body: 'Zbieraj tematy w katalogach, ucz się z lekcji i śledź swój postęp.',
    cta: 'Dalej',
  },
  {
    id: 6 as WalkthroughStepId,
    illustration: AlertsIllustration,
    title: 'Powiadomienia i asystenci AI',
    body: 'Dostaniesz alerty o limitach i paragonach, a asystenci AI mogą pomagać z zadaniami i wydatkami.',
    cta: 'Zaczynamy',
  },
];
