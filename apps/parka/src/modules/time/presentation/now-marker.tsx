/** Current-time line between two task rows (`li`). */
export const NowMarker = ({ time }: { time: string }) => (
  <li className="flex items-center gap-2 text-danger">
    <span className="sr-only">Teraz {time}</span>
    <span className="text-xs font-semibold tabular-nums" aria-hidden="true">
      {time}
    </span>
    <span
      className="h-2.5 w-2.5 shrink-0 animate-now-pulse rounded-full bg-danger-strong motion-reduce:animate-none"
      aria-hidden="true"
    />
    <span
      className="h-0.5 flex-1 rounded-full bg-danger-strong"
      aria-hidden="true"
    />
  </li>
);
