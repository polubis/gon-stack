import { copy } from './copy';

export const Intro = () => (
  <>
    <p className="text-small font-500 tracking-[0.2em] text-primary-400">
      {copy.header.eyebrow}
    </p>
    <h1 className="mt-3 text-h2 font-500 text-foreground">
      {copy.header.heading}
    </h1>
    <p className="mt-2 text-small text-foreground-secondary">
      {copy.header.lastUpdated}
    </p>
  </>
);
