const RULES = new Intl.PluralRules('pl');

/** `wydatek` (1), `wydatki` (2-4, 22-24), `wydatków` (0, 5-21, 25). */
type Forms = readonly [one: string, few: string, many: string];

export const plural = (count: number, [one, few, many]: Forms): string => {
  const rule = RULES.select(count);
  return rule === 'one' ? one : rule === 'few' ? few : many;
};

export const countLabel = (count: number, forms: Forms): string =>
  `${count} ${plural(count, forms)}`;

/** `1 zadanie`, `2 zadania`, `5 zadań`, `22 zadania`. */
export const taskCount = (count: number): string =>
  countLabel(count, ['zadanie', 'zadania', 'zadań']);
