import { APP_ROUTER, type PageUrl } from '@/shared/router/routes';

export type AppPage = {
  url: PageUrl;
  title: string;
  description: string;
};

export const APP_PAGES: readonly AppPage[] = [
  {
    url: APP_ROUTER.dashboard(),
    title: 'Pulpit | Parka',
    description: 'Najważniejsze z finansów, czasu, wiedzy i powiadomień.',
  },
  {
    url: APP_ROUTER.finance(),
    title: 'Podsumowanie | Parka',
    description: 'Twoje wydatki w wybranym miesiącu.',
  },
  {
    url: APP_ROUTER.settings(),
    title: 'Ustawienia | Parka',
    description: 'Konto, powiadomienia i prywatność.',
  },
  {
    url: APP_ROUTER.categories(),
    title: 'Kategorie | Parka',
    description: 'Zarządzaj kategoriami wydatków.',
  },
  {
    url: APP_ROUTER.categoryNew(),
    title: 'Nowa kategoria | Parka',
    description: 'Dodaj kategorię wydatków.',
  },
  {
    url: APP_ROUTER.categoryEdit(),
    title: 'Edycja kategorii | Parka',
    description: 'Zmień lub usuń kategorię wydatków.',
  },
  {
    url: APP_ROUTER.reports(),
    title: 'Raport | Parka',
    description: 'Miesięczny raport wydatków.',
  },
  {
    url: APP_ROUTER.time(),
    title: 'Czas — dzień | Parka',
    description: 'Zadania na dziś.',
  },
  {
    url: APP_ROUTER.timeWeek(),
    title: 'Czas — tydzień | Parka',
    description: 'Zadania w tygodniu.',
  },
  {
    url: APP_ROUTER.timeMonth(),
    title: 'Czas — miesiąc | Parka',
    description: 'Zadania w miesiącu.',
  },
  {
    url: APP_ROUTER.timeYear(),
    title: 'Czas — rok | Parka',
    description: 'Zadania w roku.',
  },
  {
    url: APP_ROUTER.timeRange(),
    title: 'Czas — własny zakres | Parka',
    description: 'Zadania we własnym zakresie dni.',
  },
  {
    url: APP_ROUTER.knowledge(),
    title: 'Wiedza | Parka',
    description: 'Foldery i nody wiedzy przypisane do obszarów mózgu.',
  },
  {
    url: APP_ROUTER.notifications(),
    title: 'Powiadomienia | Parka',
    description: 'Alerty o limitach i paragonach.',
  },
  {
    url: APP_ROUTER.privacy(),
    title: 'RODO i prywatność | Parka',
    description: 'Jak Parka chroni Twoje dane.',
  },
  {
    url: APP_ROUTER.aiInfo(),
    title: 'AI — jak to działa | Parka',
    description: 'Transparentne wyjaśnienie działania AI.',
  },
  {
    url: APP_ROUTER.dataExport(),
    title: 'Eksport danych | Parka',
    description: 'Pobierz swoje dane w CSV lub PDF.',
  },
  {
    url: APP_ROUTER.accessTokens(),
    title: 'Tokeny MCP | Parka',
    description: 'Dostęp dla asystentów AI do zadań i wydatków.',
  },
  {
    url: APP_ROUTER.newExpense(),
    title: 'Nowy wydatek | Parka',
    description: 'Dodaj wydatek, wgraj paragon lub dodaj wydatek cykliczny.',
  },
  {
    url: APP_ROUTER.expenseEdit(),
    title: 'Edycja wydatku | Parka',
    description: 'Zmień wydatek i jego produkty.',
  },
];
