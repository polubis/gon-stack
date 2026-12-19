type PrivacyPolicyLink = { href: string; label: string };

type PrivacyPolicyParagraph = string | readonly (string | PrivacyPolicyLink)[];

type PrivacyPolicySection = {
  id: string;
  title: string;
  paragraphs: PrivacyPolicyParagraph[];
};

const sections = [
  {
    id: 'postanowienia-ogolne',
    title: '1. Postanowienia ogólne',
    paragraphs: [
      'Niniejsza Polityka Prywatności opisuje zasady przetwarzania danych osobowych oraz wykorzystywania plików cookie i podobnych technologii w związku z korzystaniem ze strony internetowej polubinski.dev, prezentującej działalność mentoringową i konsultacyjną IT.',
      'Administratorem danych osobowych jest Adrian Połubiński, prowadzący działalność pod marką GreenOn Software (greenonsoftware.com). W sprawach związanych z przetwarzaniem danych osobowych można kontaktować się przez profil LinkedIn wskazany w sekcji 12.',
    ],
  },
  {
    id: 'jakie-dane-zbieramy',
    title: '2. Jakie dane zbieramy',
    paragraphs: [
      'Strona ma charakter wizytówki i nie zawiera formularzy, kont użytkowników ani systemu komentarzy. Nie zbieramy danych podawanych przez Ciebie na stronie.',
      'Dane przekazujesz nam bezpośrednio wyłącznie wtedy, gdy sam nawiążesz kontakt poza stroną — przez LinkedIn, rezerwację terminu w kalendarzu Google lub inny wybrany kanał. Mogą to być imię i nazwisko, dane profilu, adres e-mail, termin spotkania oraz treść wiadomości.',
      'Dane gromadzone automatycznie podczas korzystania ze strony to adres IP, rodzaj przeglądarki i urządzenia, przybliżona lokalizacja oraz informacje o sposobie korzystania ze strony — te ostatnie wyłącznie po Twojej zgodzie, za pośrednictwem Cloudflare Web Analytics (sekcja 6). Dostawca hostingu rejestruje ponadto logi serwera (adres IP, user agent, czas żądania i adres URL), przetwarzane w celu zapewnienia bezpieczeństwa i diagnostyki strony.',
      'Nie przetwarzamy szczególnych kategorii danych (danych wrażliwych) i prosimy o ich niepodawanie w korespondencji.',
    ],
  },
  {
    id: 'cele-i-podstawy',
    title: '3. Cele i podstawy prawne przetwarzania danych',
    paragraphs: [
      'Dane osobowe przetwarzamy w celu: udzielenia odpowiedzi na wiadomość i umówienia konsultacji lub mentoringu (art. 6 ust. 1 lit. b i f RODO — działania podejmowane na Twoje żądanie oraz nasz prawnie uzasadniony interes w postaci obsługi korespondencji), zapewnienia prawidłowego i bezpiecznego działania strony (art. 6 ust. 1 lit. f RODO), a także — wyłącznie za Twoją zgodą — w celu analizy statystyk odwiedzin przez Cloudflare Web Analytics (art. 6 ust. 1 lit. a RODO). Nie przetwarzamy danych w celach marketingowych ani reklamowych.',
      'Podanie danych jest zawsze dobrowolne, jednak w niektórych przypadkach niezbędne do tego, abyśmy mogli odpowiedzieć na Twoje zapytanie lub zrealizować usługę.',
      'Nie podejmujemy wobec Ciebie decyzji w sposób wyłącznie zautomatyzowany, w tym w drodze profilowania, które wywoływałoby skutki prawne lub w podobny sposób istotnie na Ciebie wpływało.',
    ],
  },
  {
    id: 'konsultacje',
    title: '4. Umawianie konsultacji i mentoring',
    paragraphs: [
      'Umówienie spotkania odbywa się poza stroną — przez kalendarz Google (Google Calendar) lub LinkedIn. Odnośniki te prowadzą do zewnętrznych serwisów, które są odrębnymi administratorami Twoich danych i przetwarzają je na zasadach określonych we własnych politykach prywatności.',
      'Dane przekazane w trakcie umawiania i prowadzenia konsultacji (np. imię i nazwisko, adres e-mail, termin, zakres tematów, a na Twoją prośbę także materiały takie jak CV) przetwarzamy w celu przygotowania i przeprowadzenia spotkania oraz kontaktu w sprawie jego terminu (art. 6 ust. 1 lit. b i f RODO).',
    ],
  },
  {
    id: 'opinie-i-tresci',
    title: '5. Opinie i treści z serwisów zewnętrznych',
    paragraphs: [
      'Opinie o mentoringu oraz lista artykułów wyświetlane na stronie pochodzą z serwisu 4markdown.com. Są pobierane po stronie serwera podczas budowania strony, nie w Twojej przeglądarce — odwiedzając stronę, nie łączysz się z tym serwisem. Opinie to dobrowolnie opublikowane przez ich autorów treści (imię lub pseudonim, opis profilu i treść opinii), prezentowane na podstawie ich publicznego udostępnienia (art. 6 ust. 1 lit. f RODO).',
      'Strona zawiera także odnośniki do serwisów zewnętrznych, m.in. LinkedIn, X, GitHub, Discord, Google Calendar, 4markdown.com i GreenOn Software. Po kliknięciu odnośnika opuszczasz stronę, a dany serwis jest odrębnym administratorem Twoich danych.',
    ],
  },
  {
    id: 'cookies',
    title: '6. Pliki cookie i podobne technologie',
    paragraphs: [
      'Strona wykorzystuje dwie kategorie: niezbędne (zapamiętanie Twojego wyboru zgód w localStorage, klucz polubinski-dev:cookie-consent, do 12 miesięcy; zawsze aktywne) oraz wydajnościowe (Cloudflare Web Analytics — statystyki odwiedzin i źródeł ruchu; ładowane wyłącznie po Twojej zgodzie). Nie stosujemy plików cookie marketingowych ani reklamowych. Czcionki i grafiki ładowane są z własnego serwera strony.',
      'Zgodę możesz udzielić lub odrzucić jednym kliknięciem w banerze, a następnie w każdej chwili zmienić za pomocą przycisku ustawień cookies (ikona ciasteczka w lewym dolnym rogu), dostępnego na każdej podstronie, także na tej. Odmowa nie ogranicza działania strony.',
    ],
  },
  {
    id: 'odbiorcy-danych',
    title: '7. Odbiorcy danych',
    paragraphs: [
      'Dostęp do danych mogą mieć podmioty świadczące na naszą rzecz usługi hostingowe, techniczne i analityczne, wyłącznie w zakresie niezbędnym do prawidłowego świadczenia tych usług i na podstawie zawartych z nimi umów powierzenia przetwarzania danych.',
      'Dostawcą hostingu i sieci CDN jest Cloudflare, który przetwarza dane (w tym logi serwera) jako podmiot przetwarzający; ten sam dostawca świadczy usługę Cloudflare Web Analytics (statystyki bez plików cookie), uruchamianą wyłącznie po Twojej zgodzie. Dane mogą być przekazywane do USA — na podstawie decyzji Komisji Europejskiej w sprawie Programu Ochrony Danych UE–USA (EU-US Data Privacy Framework) lub standardowych klauzul umownych.',
      'Dane mogą zostać ujawnione podmiotom uprawnionym na podstawie przepisów prawa, jeżeli wystąpią z takim żądaniem w oparciu o odpowiednią podstawę prawną.',
      'Nie sprzedajemy danych osobowych podmiotom trzecim.',
    ],
  },
  {
    id: 'okres-przechowywania',
    title: '8. Okres przechowywania danych',
    paragraphs: [
      'Korespondencję i dane związane z konsultacjami przechowujemy przez czas niezbędny do ich realizacji, a następnie przez okres wynikający z przepisów prawa lub do czasu zgłoszenia skutecznego sprzeciwu.',
      'Logi serwera przechowywane są przez okres ustalony przez dostawcę hostingu, niezbędny do zapewnienia bezpieczeństwa i diagnostyki strony.',
      'Dane zbierane za pośrednictwem Cloudflare Web Analytics i zapis Twojego wyboru zgód przechowywane są do momentu wycofania zgody, nie dłużej jednak niż przez 12 miesięcy od momentu jej udzielenia.',
    ],
  },
  {
    id: 'twoje-prawa',
    title: '9. Twoje prawa',
    paragraphs: [
      'Zgodnie z RODO przysługuje Ci: prawo dostępu do danych (art. 15), sprostowania (art. 16), usunięcia (art. 17), ograniczenia przetwarzania (art. 18), przenoszenia danych (art. 20) oraz sprzeciwu wobec przetwarzania opartego na prawnie uzasadnionym interesie (art. 21). Prawo sprzeciwu przysługuje Ci z przyczyn związanych z Twoją szczególną sytuacją; po jego wniesieniu przestaniemy przetwarzać dane, chyba że wykażemy ważne prawnie uzasadnione podstawy.',
      'Aby skorzystać z tych praw, napisz do nas przez LinkedIn (sekcja 12). Odpowiemy bez zbędnej zwłoki, w ciągu miesiąca od otrzymania żądania (art. 12 ust. 3 RODO). Możemy poprosić o dane niezbędne do potwierdzenia Twojej tożsamości.',
      'Jeżeli przetwarzanie odbywa się na podstawie zgody (analityka), masz prawo w każdej chwili ją wycofać — równie łatwo, jak ją wyrazić: przyciskiem ustawień cookies (ikona ciasteczka w lewym dolnym rogu każdej podstrony) lub wiadomością do nas. Wycofanie zgody nie wpływa na zgodność z prawem przetwarzania dokonanego przed jej wycofaniem (art. 7 ust. 3 RODO).',
      'Przysługuje Ci również prawo do wniesienia skargi do organu nadzorczego — Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, uodo.gov.pl), jeżeli uznasz, że przetwarzanie Twoich danych narusza obowiązujące przepisy.',
    ],
  },
  {
    id: 'bezpieczenstwo',
    title: '10. Bezpieczeństwo danych',
    paragraphs: [
      'Stosujemy odpowiednie środki techniczne i organizacyjne w celu ochrony danych osobowych, w tym połączenie szyfrowane SSL/TLS, nagłówki bezpieczeństwa i politykę Content Security Policy ograniczającą połączenia strony do zaufanych adresów oraz ograniczony dostęp do danych.',
      'Mimo stosowanych zabezpieczeń żadna metoda transmisji ani przechowywania danych w internecie nie jest w pełni bezpieczna — dokładamy jednak wszelkich starań, aby chronić Twoje dane przed nieuprawnionym dostępem.',
    ],
  },
  {
    id: 'zmiany',
    title: '11. Zmiany w Polityce Prywatności',
    paragraphs: [
      'Niniejsza Polityka Prywatności może być okresowo aktualizowana, w szczególności w związku ze zmianą przepisów prawa lub zakresu świadczonych usług. Aktualna wersja jest zawsze dostępna na tej stronie wraz z datą ostatniej aktualizacji.',
    ],
  },
  {
    id: 'kontakt',
    title: '12. Kontakt',
    paragraphs: [
      [
        'W sprawach dotyczących niniejszej Polityki Prywatności oraz przetwarzania danych osobowych możesz skontaktować się z nami przez profil LinkedIn: ',
        {
          href: 'https://www.linkedin.com/in/adrian-po%C5%82ubi%C5%84ski-281ab2172/',
          label: 'Adrian Połubiński na LinkedIn',
        },
        '.',
      ],
    ],
  },
] satisfies PrivacyPolicySection[];

export const copy = {
  meta: {
    siteName: 'Adrian Połubiński — mentoring IT | polubinski.dev',
    title: 'Polityka prywatności — Adrian Połubiński',
    description:
      'Polityka prywatności i cookies strony polubinski.dev oraz działalności GreenOn Software — jakie dane zbieramy, w jakim celu je przetwarzamy oraz jakie prawa Ci przysługują.',
    keywords:
      'polityka prywatności, polityka cookies, RODO, ochrona danych osobowych, administrator danych, zgoda na cookies, pliki cookie, Adrian Połubiński, GreenOn Software, polubinski.dev, mentoring IT',
    imageAlt: 'Adrian Połubiński',
  },

  header: {
    back: 'Wróć',
    eyebrow: 'DOKUMENT PRAWNY',
    heading: 'Polityka prywatności',
    lastUpdated: 'Ostatnia aktualizacja: 19 grudnia 2026',
  },

  sections,
} as const;
