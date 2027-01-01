import type {
  WalkthroughStep,
  WalkthroughStepId,
} from '@/shared/walkthrough/domain/models';
import { APP_ROUTER } from '@/shared/router/routes';
import {
  DashboardScene,
  ExpenseScene,
  ExportScene,
  LimitsScene,
  RecurringScene,
  ReportScene,
  ScanScene,
} from './scenes/finance';
import {
  BacklogScene,
  CommentsScene,
  HistoryScene,
  PeriodsScene,
  StatusesScene,
} from './scenes/time';
import {
  CatalogsScene,
  ProgressScene,
  QuizScene,
  ReelsScene,
  ShareScene,
} from './scenes/knowledge';
import {
  AssistantsScene,
  NotificationsScene,
  PrivacyScene,
} from './scenes/account';

type Scene = Omit<WalkthroughStep, 'id' | 'cta'>;

/** One scene per user feature, grouped by module, in app order. */
const SCENES: Scene[] = [
  {
    group: 'Start',
    illustration: DashboardScene,
    title: 'Witaj w Parce',
    body: 'Finanse, czas i wiedza w jednym miejscu. Pulpit pokazuje najważniejsze z każdego modułu.',
    tryHref: APP_ROUTER.dashboard(),
  },
  {
    group: 'Finanse',
    illustration: ExpenseScene,
    title: 'Nowy wydatek',
    body: 'Wpisz sklep, kwotę i kategorię. Wydatek od razu ląduje na liście miesiąca.',
    tryHref: APP_ROUTER.newExpense(),
  },
  {
    group: 'Finanse',
    illustration: RecurringScene,
    title: 'Wydatki cykliczne',
    body: 'Stałe opłaty dodasz raz. Parka sama zapisze je w kolejnych miesiącach.',
    tryHref: APP_ROUTER.newExpense({ type: 'recurring' }),
  },
  {
    group: 'Finanse',
    illustration: ScanScene,
    title: 'Skan paragonu',
    body: 'Zrób zdjęcie paragonu, a Parka odczyta sklep, kwotę i produkty za Ciebie.',
    tryHref: APP_ROUTER.newExpense(),
  },
  {
    group: 'Finanse',
    illustration: LimitsScene,
    title: 'Kategorie i limity',
    body: 'Ustaw limit na miesiąc lub kategorię. Pasek pokaże, ile zostało, i ostrzeże przed końcem.',
    tryHref: APP_ROUTER.finance(),
  },
  {
    group: 'Finanse',
    illustration: ReportScene,
    title: 'Raport miesiąca',
    body: 'Raport pokazuje, na co idą pieniądze, z podziałem na kategorie.',
    tryHref: APP_ROUTER.reports(),
  },
  {
    group: 'Finanse',
    illustration: ExportScene,
    title: 'Eksport danych',
    body: 'Pobierz swoje wydatki jako CSV lub PDF, kiedy tylko chcesz.',
    tryHref: APP_ROUTER.dataExport(),
  },
  {
    group: 'Czas',
    illustration: PeriodsScene,
    title: 'Dzień, tydzień, miesiąc',
    body: 'Planuj zadania na dzień, tydzień lub miesiąc i przełączaj widok jednym ruchem.',
    tryHref: APP_ROUTER.time(),
  },
  {
    group: 'Czas',
    illustration: BacklogScene,
    title: 'Backlog',
    body: 'Zadania bez terminu czekają w backlogu. Daj im dzień, gdy przyjdzie pora.',
    tryHref: APP_ROUTER.time(),
  },
  {
    group: 'Czas',
    illustration: StatusesScene,
    title: 'Statusy zadań',
    body: 'Prowadź zadanie przez własne statusy, od pomysłu do zrobionego.',
    tryHref: APP_ROUTER.time(),
  },
  {
    group: 'Czas',
    illustration: CommentsScene,
    title: 'Komentarze i załączniki',
    body: 'Dopisuj komentarze i dołączaj do zadania zdjęcia, pliki lub nagrania.',
    tryHref: APP_ROUTER.time(),
  },
  {
    group: 'Czas',
    illustration: HistoryScene,
    title: 'Historia zmian',
    body: 'Każda zmiana zadania trafia do historii: co się zmieniło i kiedy.',
    tryHref: APP_ROUTER.time(),
  },
  {
    group: 'Wiedza',
    illustration: CatalogsScene,
    title: 'Katalogi i lekcje',
    body: 'Układaj wiedzę w katalogi i lekcje, a potem przerabiaj je krok po kroku.',
    tryHref: APP_ROUTER.knowledge(),
  },
  {
    group: 'Wiedza',
    illustration: ReelsScene,
    title: 'Rolki',
    body: 'Krótkie karty do szybkiej powtórki. Przesuń, by zobaczyć kolejną.',
    tryHref: APP_ROUTER.knowledge(),
  },
  {
    group: 'Wiedza',
    illustration: QuizScene,
    title: 'Quiz i egzamin',
    body: 'Sprawdź się w quizie lub egzaminie. Od razu widzisz, co już umiesz.',
    tryHref: APP_ROUTER.knowledge(),
  },
  {
    group: 'Wiedza',
    illustration: ProgressScene,
    title: 'Postęp nauki',
    body: 'Śledź, ile lekcji za Tobą i które lekcje warto powtórzyć.',
    tryHref: APP_ROUTER.knowledge(),
  },
  {
    group: 'Wiedza',
    illustration: ShareScene,
    title: 'Link do wiedzy',
    body: 'Udostępnij wybrane lekcje linkiem. Odbiorca nie musi mieć konta.',
    tryHref: APP_ROUTER.knowledge(),
  },
  {
    group: 'Konto',
    illustration: NotificationsScene,
    title: 'Powiadomienia',
    body: 'Powiadomienia pokażą zmiany w Twoich danych, także te od asystentów AI.',
    tryHref: APP_ROUTER.notifications(),
  },
  {
    group: 'Konto',
    illustration: AssistantsScene,
    title: 'Asystenci AI',
    body: 'Utwórz token, a asystent AI (MCP) pomoże z zadaniami, wydatkami i wiedzą.',
    tryHref: APP_ROUTER.accessTokens(),
  },
  {
    group: 'Konto',
    illustration: PrivacyScene,
    title: 'Prywatność',
    body: 'Dane trzymamy w UE i szyfrujemy. Usuniesz je w każdej chwili.',
    tryHref: APP_ROUTER.privacy(),
  },
];

export const STEPS: WalkthroughStep[] = SCENES.map((scene, index) => ({
  ...scene,
  id: (index + 1) as WalkthroughStepId,
  cta:
    index === 0
      ? 'Pokaż więcej'
      : index === SCENES.length - 1
        ? 'Zaczynamy'
        : 'Dalej',
}));
