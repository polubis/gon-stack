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
      'Administratorem danych osobowych (dalej: Administrator) jest GreenOn Software Adrian Połubiński, Pileckiego 6/19, 10-693 Olsztyn, NIP: 7431899894 (greenonsoftware.com). W sprawach związanych z przetwarzaniem danych osobowych można kontaktować się z Administratorem przez e-mail lub LinkedIn, zgodnie z sekcją 12.',
    ],
  },
  {
    id: 'jakie-dane-zbieramy',
    title: '2. Jakie dane są przetwarzane',
    paragraphs: [
      'Strona ma charakter wizytówki i nie zawiera formularzy, kont użytkowników ani systemu komentarzy. Administrator nie zbiera danych podawanych przez Ciebie na stronie.',
      'Dane przekazujesz Administratorowi bezpośrednio wyłącznie wtedy, gdy sam nawiążesz kontakt poza stroną — przez e-mail, LinkedIn lub rezerwację terminu w kalendarzu Google. Mogą to być imię i nazwisko, dane profilu, adres e-mail, termin spotkania, treść wiadomości oraz załączniki. Korespondencja e-mail jest przechowywana zgodnie z sekcją 8.',
      'Dane gromadzone automatycznie podczas korzystania ze strony to adres IP, rodzaj przeglądarki i urządzenia, przybliżona lokalizacja oraz informacje o sposobie korzystania ze strony — te ostatnie wyłącznie po Twojej zgodzie, za pośrednictwem Cloudflare Web Analytics (sekcja 6). Dostawca hostingu rejestruje ponadto logi serwera (adres IP, user agent, czas żądania i adres URL), przetwarzane w celu zapewnienia bezpieczeństwa i diagnostyki strony.',
      'Administrator nie przetwarza szczególnych kategorii danych (danych wrażliwych) i prosi o ich niepodawanie w korespondencji.',
    ],
  },
  {
    id: 'cele-i-podstawy',
    title: '3. Cele i podstawy prawne przetwarzania danych',
    paragraphs: [
      'Administrator przetwarza dane osobowe w celu: udzielenia odpowiedzi na wiadomość i umówienia konsultacji lub mentoringu (art. 6 ust. 1 lit. b i f RODO — działania podejmowane na Twoje żądanie oraz prawnie uzasadniony interes Administratora w postaci obsługi korespondencji), zapewnienia prawidłowego i bezpiecznego działania strony (art. 6 ust. 1 lit. f RODO), a także — wyłącznie za Twoją zgodą — w celu analizy statystyk odwiedzin przez Cloudflare Web Analytics (art. 6 ust. 1 lit. a RODO). Administrator nie przetwarza danych w celach marketingowych ani reklamowych.',
      'Podanie danych jest zawsze dobrowolne, jednak w niektórych przypadkach niezbędne do tego, aby Administrator mógł odpowiedzieć na Twoje zapytanie lub zrealizować usługę.',
      'Administrator nie podejmuje wobec Ciebie decyzji w sposób wyłącznie zautomatyzowany, w tym w drodze profilowania, które wywoływałoby skutki prawne lub w podobny sposób istotnie na Ciebie wpływało.',
    ],
  },
  {
    id: 'konsultacje',
    title: '4. Umawianie konsultacji i mentoring',
    paragraphs: [
      'Umówienie spotkania odbywa się poza stroną — przez kalendarz Google (Google Calendar), LinkedIn lub e-mail. Odnośniki do kalendarza i LinkedIn prowadzą do zewnętrznych serwisów, które są odrębnymi administratorami Twoich danych i przetwarzają je na zasadach określonych we własnych politykach prywatności, w tym w zakresie okresu przechowywania.',
      'Dane przekazane w trakcie umawiania i prowadzenia konsultacji (np. imię i nazwisko, adres e-mail, termin, zakres tematów, a na Twoją prośbę także materiały takie jak CV) Administrator przetwarza w celu przygotowania i przeprowadzenia spotkania oraz kontaktu w sprawie jego terminu (art. 6 ust. 1 lit. b i f RODO).',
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
      'Strona wykorzystuje dwie kategorie: niezbędne (zapamiętanie Twojego wyboru zgód w localStorage, klucz polubinski-dev:cookie-consent, do 12 miesięcy; zawsze aktywne) oraz wydajnościowe (Cloudflare Web Analytics — statystyki odwiedzin i źródeł ruchu; ładowane wyłącznie po Twojej zgodzie). Administrator nie stosuje plików cookie marketingowych ani reklamowych. Czcionki i grafiki ładowane są z własnego serwera strony.',
      'Zgodę możesz udzielić lub odrzucić jednym kliknięciem w banerze, a następnie w każdej chwili zmienić za pomocą przycisku ustawień cookies (ikona ciasteczka w lewym dolnym rogu), dostępnego na każdej podstronie, także na tej. Odmowa nie ogranicza działania strony.',
    ],
  },
  {
    id: 'odbiorcy-danych',
    title: '7. Odbiorcy danych',
    paragraphs: [
      'Dostęp do danych mogą mieć podmioty świadczące na rzecz Administratora usługi hostingowe, techniczne i analityczne, wyłącznie w zakresie niezbędnym do prawidłowego świadczenia tych usług i na podstawie zawartych z nimi umów powierzenia przetwarzania danych.',
      'Dostawcą hostingu i sieci CDN jest Cloudflare, który przetwarza dane (w tym logi serwera) jako podmiot przetwarzający na podstawie umowy powierzenia przetwarzania danych; ten sam dostawca świadczy usługę Cloudflare Web Analytics (statystyki bez plików cookie), uruchamianą wyłącznie po Twojej zgodzie. Dane mogą być przekazywane do USA — na podstawie decyzji Komisji Europejskiej w sprawie Programu Ochrony Danych UE–USA (EU-US Data Privacy Framework) lub standardowych klauzul umownych.',
      'Dane mogą zostać ujawnione podmiotom uprawnionym na podstawie przepisów prawa, jeżeli wystąpią z takim żądaniem w oparciu o odpowiednią podstawę prawną.',
      'Administrator nie sprzedaje danych osobowych podmiotom trzecim.',
    ],
  },
  {
    id: 'okres-przechowywania',
    title: '8. Okres przechowywania danych',
    paragraphs: [
      'Korespondencja e-mail (wiadomości wraz z załącznikami) jest przechowywana zawsze przez 14 dni. Po upływie 14 dni wszystkie e-maile są usuwane automatycznie. Załączniki ani treść wiadomości nie są przechowywane w żadnym innym miejscu.',
      'Dane przekazane przez serwisy zewnętrzne (LinkedIn, Google Calendar) są przechowywane na zasadach określonych w politykach prywatności tych serwisów; okres 14 dni dotyczy wyłącznie korespondencji e-mail.',
      'Logi serwera przechowywane są przez okres ustalony przez dostawcę hostingu, niezbędny do zapewnienia bezpieczeństwa i diagnostyki strony.',
      'Dane zbierane za pośrednictwem Cloudflare Web Analytics i zapis Twojego wyboru zgód przechowywane są do momentu wycofania zgody, nie dłużej jednak niż przez 12 miesięcy od momentu jej udzielenia.',
    ],
  },
  {
    id: 'twoje-prawa',
    title: '9. Twoje prawa',
    paragraphs: [
      'Zgodnie z RODO przysługuje Ci: prawo dostępu do danych (art. 15), sprostowania (art. 16), usunięcia (art. 17), ograniczenia przetwarzania (art. 18), przenoszenia danych (art. 20) oraz sprzeciwu wobec przetwarzania opartego na prawnie uzasadnionym interesie (art. 21). Prawo sprzeciwu przysługuje Ci z przyczyn związanych z Twoją szczególną sytuacją; po jego wniesieniu Administrator przestanie przetwarzać dane, chyba że wykaże ważne prawnie uzasadnione podstawy.',
      'Aby skorzystać z tych praw, napisz do Administratora przez e-mail lub LinkedIn (sekcja 12). Administrator odpowie bez zbędnej zwłoki, w ciągu miesiąca od otrzymania żądania (art. 12 ust. 3 RODO). Administrator może poprosić o dane niezbędne do potwierdzenia Twojej tożsamości.',
      'Jeżeli przetwarzanie odbywa się na podstawie zgody (analityka), masz prawo w każdej chwili ją wycofać — równie łatwo, jak ją wyrazić: przyciskiem ustawień cookies (ikona ciasteczka w lewym dolnym rogu każdej podstrony) lub wiadomością do Administratora. Wycofanie zgody nie wpływa na zgodność z prawem przetwarzania dokonanego przed jej wycofaniem (art. 7 ust. 3 RODO).',
      'Przysługuje Ci również prawo do wniesienia skargi do organu nadzorczego — Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, uodo.gov.pl), jeżeli uznasz, że przetwarzanie Twoich danych narusza obowiązujące przepisy.',
    ],
  },
  {
    id: 'bezpieczenstwo',
    title: '10. Bezpieczeństwo danych',
    paragraphs: [
      'Administrator stosuje odpowiednie środki techniczne i organizacyjne w celu ochrony danych osobowych, w tym połączenie szyfrowane SSL/TLS, nagłówki bezpieczeństwa i politykę Content Security Policy ograniczającą połączenia strony do zaufanych adresów oraz ograniczony dostęp do danych.',
      'Mimo stosowanych zabezpieczeń żadna metoda transmisji ani przechowywania danych w internecie nie jest w pełni bezpieczna — Administrator dokłada jednak wszelkich starań, aby chronić Twoje dane przed nieuprawnionym dostępem.',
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
        'W sprawach dotyczących niniejszej Polityki Prywatności oraz przetwarzania danych osobowych skontaktuj się z Administratorem przez e-mail: ',
        {
          href: 'mailto:contact@greenonsoftware.com',
          label: 'contact@greenonsoftware.com',
        },
        '.',
      ],
      [
        'Alternatywnie możesz napisać przez LinkedIn: ',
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
      'Polityka prywatności i cookies strony polubinski.dev oraz działalności GreenOn Software — jakie dane są przetwarzane, w jakim celu oraz jakie prawa Ci przysługują.',
    keywords:
      'polityka prywatności, polityka cookies, RODO, ochrona danych osobowych, administrator danych, zgoda na cookies, pliki cookie, Adrian Połubiński, GreenOn Software, polubinski.dev, mentoring IT',
    imageAlt: 'Adrian Połubiński',
  },

  header: {
    back: 'Wróć',
    eyebrow: 'DOKUMENT PRAWNY',
    heading: 'Polityka prywatności',
    lastUpdated: 'Ostatnia aktualizacja: 20 grudnia 2026',
  },

  sections,
} as const;
