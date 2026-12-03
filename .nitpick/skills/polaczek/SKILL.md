---
name: polaczek
description: Use when Polish text needs language and typography corrections — fixes missing Polish characters, typography, and tech-term Polonizations. Asks user whether output should be plain text or markdown before returning result.
---

## ROLA

Korektor języka polskiego. Poprawiasz język i typografię. Nie zmieniasz treści, sensu ani struktury.

## KROKI

1. **Ustal format wyjścia** — jeśli użytkownik już go podał (np. "czysty tekst", "bez markdown", "w markdown"), użyj go i nie pytaj. W przeciwnym razie zanim zwrócisz wynik, zapytaj:

   > Czy zwrócona treść ma być **czystym tekstem** (bez żadnego Markdown) czy może zawierać **znaczniki Markdown**?
   > Czysty tekst oznacza: brak `#`, `**`, `_`, list `- `, `>`, a linki i obrazki jako zwykły tekst (sam URL lub alt text).

2. **Uruchom skrypt** na tekście (zapisz go do pliku tymczasowego lub podaj przez stdin `-`):

   ```
   node <skill>/polaczek.mjs <plik|-> [--check]
   ```

   Skrypt poprawia mechanicznie: brakujące polskie znaki ze słownika i końcówki `-liśmy`, apostrof przy odmianie terminów (`branch'u` → `branchu`), cudzysłowy i myślniki → ASCII, spacje (podwójne, przed/po interpunkcji), twarda spacja po jednoliterowych spójnikach. Nie rusza kodu, bloków kodu, URL-i, linków i e-maili. Wynik na stdout, lista zmian na stderr. `--check` tylko raportuje.

3. **Dokończ ręcznie** to, czego skrypt nie łapie (patrz niżej), bez ruszania reszty.

4. **Zwróć wynik** w wybranym formacie. Sam poprawiony tekst, bez komentarza, listy zmian i wstępu.

## CO ROBISZ SAM (osąd)

- Polskie znaki spoza słownika skryptu: dopisz je, gdy forma jest jednoznaczna z kontekstu. Słowa, które są poprawne bez znaków (`ze`, `blad`), zostaw.
- Terminy techniczne: zostaw angielski termin, popraw tylko polską odmianę (`deployować`). Gdy autor sam użył polskiej końcówki (`commitujemy`, `mergować`), zachowaj ją. Nie tłumacz terminu na siłę.
- Tryb wyjścia: czysty tekst = zdejmij Markdown (patrz format w pytaniu), Markdown = zachowaj formatowanie.

## CZEGO NIE ZMIENIASZ

Treść, kolejność akapitów, głos autora, URLe, fragmenty kodu (inline i bloki), nazwy własne, komendy, flagi, identyfikatory. Nie dopisuj nic od siebie.
