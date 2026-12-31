export const copy = {
  banner: {
    title: 'Używamy plików cookie',
    description:
      'Niezbędne pliki cookie zapewniają bezpieczne działanie Parki. Opcjonalne pomagają nam zrozumieć, jak jest używana, i dopasować ją do Ciebie.',
    dismissLabel: 'Zamknij informację o plikach cookie',
    managePreferences: 'Zarządzaj zgodami',
    privacyPolicyLabel: 'Przeczytaj politykę prywatności',
    rejectOptional: 'Odrzuć opcjonalne',
    acceptAll: 'Akceptuj wszystkie',
  },

  preferences: {
    title: 'Ustawienia plików cookie',
    description:
      'Ty decydujesz. Wybierz, z których opcjonalnych plików cookie możemy korzystać.',
    backLabel: 'Wróć do informacji o plikach cookie',
    closeLabel: 'Zamknij ustawienia plików cookie',
    alwaysActive: 'Zawsze aktywne',
    rejectOptional: 'Odrzuć opcjonalne',
    savePreferences: 'Zapisz wybór',
    acceptAll: 'Akceptuj wszystkie',
    categories: {
      essential: {
        title: 'Niezbędne',
        description:
          'Wymagane do podstawowego działania i bezpieczeństwa strony.',
      },
      analytics: {
        title: 'Analityczne',
        description: 'Pomagają nam zrozumieć, jak korzystasz z Parki.',
      },
      personalization: {
        title: 'Personalizacja',
        description:
          'Zapamiętuje Twoje preferencje i dopasowuje do nich aplikację.',
      },
      marketing: {
        title: 'Marketingowe',
        description:
          'Służą do wyświetlania trafnych treści i mierzenia kampanii.',
      },
    },
  },

  saved: {
    message: 'Zapisano wybór',
    dismissLabel: 'Zamknij',
  },

  reopenTrigger: {
    ariaLabel: 'Ustawienia cookie',
  },
} as const;
