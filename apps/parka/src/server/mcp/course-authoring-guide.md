# Course authoring guide (Parka knowledge module)

Read this before you create any course. Then build lessons with `create_knowledge_lesson`.

## Mapping

| Parka    | Course meaning                                       |
| -------- | ---------------------------------------------------- |
| category | a course                                             |
| catalog  | a course or a module of it                           |
| topic    | a lesson                                             |
| reel     | a step of a lesson (Markdown, 1 to 12000 characters) |

A topic without `studyDay` lands in the backlog (the explicit `inBacklog` flag; pass `inBacklog: false` to keep it out). Set a study day, or leave it empty on purpose and say so to the user.

## Lesson skeleton

1. Course glossary lives in lesson 0.1. Later lessons link to it, they do not redefine.
2. Intro with a problem: what hurts without this knowledge.
3. Build a real thing, step by step, one reel per step.
4. Break it on purpose, then fix it. Show the error text.
5. Diagram: a `mermaid` block (see Mermaid block), or ASCII about 50 characters wide at most inside a code block.
6. Exam traps, each as: situation / why / what you do.
7. Quiz: few questions in one reel as a `quiz` block (see Quiz block). Answers are marked in the block, no separate answers reel.
8. Exam (only when the user asks for a graded test): one reel with an `exam` block (see Exam block). Not a replacement for the quiz.
9. Summary.

## Quiz block

A fenced block with the language `quiz` becomes interactive in the reel. Questions are separated by a line with `---`. Each has `type:` and `question:`.

- `type: text`: open answer. Add `answer:`, alternatives split by `|`. Case and extra spaces are ignored.
- `type: single`: one correct option. Options are `- [x] correct` and `- [ ] wrong`, exactly one `[x]`.
- `type: multiple`: several correct options, at least one `[x]`. Every correct one must be picked.
- At least two options for `single` and `multiple`.
- Options of `single` and `multiple` are shown to the reader in random order (quiz and exam). Never write an option that depends on its place: no "all of the above", "none of the above", "A and B", "as above" or numbered order. Name the content instead ("all of these roles").

An invalid block (missing `question:`, no correct option, two correct in `single`, a trailing `---`) is refused on save: `create_knowledge_lesson`, `create_knowledge_reel` and `update_knowledge_reel` name the block, the question and the reason, so fix it and call again. Answers are never stored. Plain text only inside the block, no Markdown formatting.

```quiz
type: text
question: What does RLS stand for?
answer: Row Level Security
---
type: single
question: Which clause filters rows in a policy?
- [x] using
- [ ] returning
---
type: multiple
question: Which are Postgres roles used by Supabase?
- [x] anon
- [x] authenticated
- [ ] guest
```

## Exam block

A fenced block with the language `exam` is a graded quiz. The questions are written exactly like a quiz (same `type:`, `question:`, `answer:`, options, `---` between questions). The difference is a header of three REQUIRED lines before the first question:

- `attempts:` how many times the reader may take the exam, a whole number 1 to 10.
- `duration:` minutes for the whole exam, a whole number 1 to 240.
- `question-time:` seconds for one question, a whole number 5 to 600, never longer than the whole exam.

A missing or out of range line is an error: `create_knowledge_lesson`, `create_knowledge_reel` and `update_knowledge_reel` refuse the body and say which line is wrong, so fix it and call again. Do not guess the values: ask the user when the source does not give them.

What the reader gets: on the first interaction a notice (this is an exam, N attempts, total time, time per question, the result is saved), then one question at a time with a countdown. A question left unanswered when its time ends counts as wrong. When the total time ends, the rest counts as wrong. The result is saved to the reader's account when signed in; for an anonymous visitor of a shared link it is saved under a random id of the device, so it can be tied to that device. The answers are never stored.

Rules: use an exam rarely, at the end of a lesson or a course, never as a replacement for the practice quiz. Plain text only inside the block. Several exams in one reel are allowed but keep one.

```exam
attempts: 2
duration: 10
question-time: 60
---
type: single
question: Which clause filters rows in a policy?
- [x] using
- [ ] returning
---
type: text
question: What does RLS stand for?
answer: Row Level Security
```

## Mermaid block

A fenced block (``` or ~~~) with the language `mermaid` renders as a diagram. Plain Mermaid source, for example `flowchart`, `sequenceDiagram`, `erDiagram`.

- Source up to 20000 characters, but a reel is 12000 anyway.
- Strict mode: no HTML in labels, no click handlers or links. Use plain text labels.
- Invalid source is NOT refused over MCP and shows as plain code, so keep the syntax simple and correct (only the app editor warns about it).
- Describe every diagram, in the course language: `accTitle: short name` and `accDescr: what it shows` on their own lines under the diagram type. Screen readers read them as the alt text (`name: description`); without them it is only "Diagram Mermaid".
- A longer description may span lines inside `accDescr { ... }`.
- `mindmap`, `sankey` and `block` diagrams do not accept these lines (the diagram shows as code): describe those in the text around them.

```mermaid
flowchart LR
  accTitle: Row Level Security check
  accDescr: A request passes the RLS policy. Allowed requests get rows, denied ones get nothing.
  A[Request] --> B{RLS policy}
  B -->|allowed| C[Rows]
  B -->|denied| D[Nothing]
```

## Slideshow block

A fenced block with the language `slideshow` becomes a carousel (buttons, arrow keys, swipe). Slides are separated by a line with `---`. Empty slides are dropped.

- A slide is Markdown: headings, lists, bold, code, tables.
- A line that is only `![alt](https://...)` becomes an image. Only `http` and `https` URLs, no `data:` or relative paths. Any other URL shows as plain text. Give a real `alt`.
- An image must be alone on its line. Inline images in a sentence are not supported.
- A code fence inside a slide needs a longer outer fence (four backticks) or `~~~` outside. Never put a line with `---` inside a slide code, it splits the slide.

```slideshow
## Step 1
Create the table.
---
## Step 2
![Schema diagram](https://example.com/schema.png)
Enable RLS.
```

## Timeline block

A fenced block with the language `timeline` becomes a vertical timeline. Stages are separated by a line with `---`. The first line of a stage is its title (a leading `#` is dropped), the rest is Markdown shown in smaller type.

- Good for history, release steps, request flow in time.
- No images in a timeline. Keep each stage short.
- A line with `---` inside stage code splits the stage, so avoid it.

```timeline
1995
Brendan Eich writes the first version in 10 days.
---
2015
ES6 lands: `let`, `const`, classes.
```

## Beginner perspective

Explain every term at its first use, in one plain sentence. Never assume prior knowledge that the glossary does not give.

## Technical rules

- Lists may be nested: indent a child item 2 or more spaces past its parent. Bullet and numbered lists mix. Keep it to 3 levels (at most 5 are indented), no blank lines inside one list.
- Add reels in order. The order of the `reels` array is the order in the app.
- Lessons go to the end of their catalog. To set their order, pass `position` (from 0) to `create_knowledge_lesson`, always when creating them in parallel.
- After you move a reel (`update_knowledge_reel` position), check the order with `get_knowledge_topic`.
- Tags: call `list_knowledge_tags` first and reuse names. No duplicates (case is ignored). Missing tags are created by `create_knowledge_lesson`.
- Delete nothing without an explicit request. Deleting a catalog deletes all its content.
- Mark facts you did not verify, in the text (for example "unverified").
- One reel stays under 12000 characters, blocks included (quiz, exam, mermaid, slideshow, timeline). A lesson has at most 30 reels per call: split longer lessons.

## Style

Write in the voice of the reference below. Take the voice, not the structure: the structure of a lesson comes from the skeleton above.

- Provocative title.
- Open with a myth or a question.
- A paragraph that states the goal.
- Humor with rationed emoticons: `(¬_¬ )` and `(⌐■_■)`. Not in every paragraph.
- Headings that carry a narrative.
- **Bold** for key terms, and "A teraz najważniejsze:" style emphasis (in the course language).
- Analogies from everyday life.
- Address the reader directly. Short sentences.
- End with a "Summing up" section and a question to the reader.

### Voice reference (do not copy)

> # Od chaosu do dominacji w sieci
>
> Przyjrzyjmy się językowi JavaScript. Często słyszy się, że jest _chaotyczny_, _nieprzewidywalny_ i pełen dziwactw. Z drugiej strony, jest dosłownie wszędzie i napędza niemal całą interaktywną sieć. Jak to możliwe, że technologia z taką reputacją osiągnęła taką dominację? Czy to tylko kwestia bycia "w dobrym miejscu o dobrym czasie"?
>
> Rzeczywistość, jak zwykle, jest **znacznie bardziej skomplikowana**... (¬_¬ )
>
> Zanim zaczniemy wnikać w technikalia i składnię, kluczowe jest zrozumienie otaczającego go kontekstu. To on daje pojęcie o tym, jak specyficzną technologią jest JavaScript i pozwala spojrzeć na jego zawiłości z odpowiedniej perspektywy.
>
> Celem tego artykułu jest szybkie i bezbolesne wyjaśnienie fundamentalnych kwestii: skąd wziął się ten pozorny chaos, jak język jest dzisiaj rozwijany w uporządkowany sposób, dlaczego jest tak elastyczny i ostatecznie – czemu jest absolutnie kluczową technologią, którą warto znać.
>
> ## Geneza w 10 Dni i Dziedzictwo Chaosu
>
> Pierwsze skojarzenie z chaosem w JS? Pewnie `[] == ![]` daje `true`. Skąd się biorą takie rzeczy? Aby to zrozumieć, musimy cofnąć się do 1995 roku. **Brendan Eich**, pracując dla **Netscape**, dostał zadanie: stworzyć "prosty język skryptowy" do przeglądarki. Miał na to... **10 dni**.
>
> W tak krótkim czasie nie da się zaprojektować idealnego języka. Wiele decyzji podejmowano w pośpiechu, a niektóre "dziwactwa" i niespójności (jak dwa sposoby porównywania wartości `==` vs `===` czy istnienie zarówno `null` jak i `undefined`) stały się częścią języka.
>
> **A teraz najważniejsze:** z powodu **wstecznej kompatybilności** – świętej zasady internetu, która mówi "nie psuj starych stron" – te wczesne decyzje zostały z nami na zawsze.
>
> ## Język Wielu Paradygmatów – Szwajcarski Scyzoryk Programisty
>
> Często mówi się, że JavaScript jest językiem **wieloparadygmatowym**. To mądre słowo oznacza po prostu, że nie zmusza Cię do jednego, sztywnego stylu kodowania. To jak posiadanie szwajcarskiego scyzoryka zamiast jednego noża.
>
> _Ehh, tak, wiem, że React to biblioteka, a nie framework... ale wiecie, o co chodzi ;)_
>
> ## Podsumowując – Kontekst Jest Kluczem
>
> Często popełnianym błędem przy nauce programowania jest skakanie prosto w składnię i technikalia języka, z pominięciem jego _duszy_. Kiedy rozumiemy, że język powstał w 10 dni, jego dziwactwa przestają być tylko irytującymi błędami, a stają się historyczną ciekawostką, z którą nauczyliśmy się żyć.
>
> A teraz pytanie do Ciebie: która z "dziwnych" części JavaScriptu najbardziej Cię kiedyś zaskoczyła? Daj znać w komentarzach! (⌐■_■)

### Technical reel example (this style)

```markdown
## Why does `[] == ![]` say true? (¬_¬ )

Looks like a bug. It is not. JavaScript tried to be _helpful_.

**Here is the key point:** `==` converts types before it compares.
Think of a waiter who "fixes" your order before the kitchen sees it.

1. `![]` is `false` (an array is truthy, `!` flips it)
2. `[] == false` makes both sides numbers
3. `0 == 0` is `true`

Fix: use `===`. No waiter, no surprises. (⌐■_■)
```

## Language notes

The language note for your language follows below, appended by the server.
