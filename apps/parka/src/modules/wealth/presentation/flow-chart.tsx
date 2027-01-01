import { monthNameLabel } from '@/shared/date/date';
import { money, signedMoney } from '../domain/labels';

export type FlowMonth = { month: string; income: number; expenses: number };

const monthShort = (month: string): string =>
  monthNameLabel(Number(month.slice(5, 7)) - 1, 'short');

/**
 * Income next to expenses per month: a green bar taller than the grey one is
 * a month that saved. The net of the month sits under its name.
 */
export const FlowChart = ({
  months,
  caption,
}: {
  months: FlowMonth[];
  caption: string;
}) => {
  const top = Math.max(1, ...months.flatMap((m) => [m.income, m.expenses]));
  return (
    <figure className="m-0 flex flex-col gap-3">
      <figcaption className="sr-only">{caption}</figcaption>
      <div
        aria-hidden="true"
        className="flex h-36 items-end gap-2 md:h-44 md:gap-4"
      >
        {months.map((m) => (
          <div
            key={m.month}
            className="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 md:gap-1"
          >
            <div
              className="w-full max-w-6 origin-bottom animate-rise rounded-t-md bg-gain motion-reduce:animate-none"
              style={{ height: `${Math.max(1, (m.income / top) * 100)}%` }}
              title={`Przychody: ${money(m.income)}`}
            />
            <div
              className="w-full max-w-6 origin-bottom animate-rise rounded-t-md bg-track-strong motion-reduce:animate-none"
              style={{ height: `${Math.max(1, (m.expenses / top) * 100)}%` }}
              title={`Wydatki: ${money(m.expenses)}`}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex gap-2 md:gap-4">
        {months.map((m) => {
          const net = m.income - m.expenses;
          return (
            <div
              key={m.month}
              className="flex min-w-0 flex-1 flex-col items-center"
            >
              <span className="text-xs text-ink-soft">
                {monthShort(m.month)}
              </span>
              <span
                className={
                  net >= 0
                    ? 'truncate text-micro font-semibold text-gain max-md:hidden'
                    : 'truncate text-micro font-semibold text-danger max-md:hidden'
                }
              >
                {signedMoney(Math.round(net))}
              </span>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Miesiąc</th>
            <th scope="col">Przychody</th>
            <th scope="col">Wydatki</th>
            <th scope="col">Bilans</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{m.month}</th>
              <td>{money(m.income)}</td>
              <td>{money(m.expenses)}</td>
              <td>{signedMoney(m.income - m.expenses)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

export const FlowLegend = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className="size-2.5 rounded-sm bg-gain" />
      Przychody
    </li>
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="size-2.5 rounded-sm bg-track-strong"
      />
      Wydatki
    </li>
  </ul>
);
