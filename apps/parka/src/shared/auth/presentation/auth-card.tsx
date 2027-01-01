import type { ReactNode } from 'react';
import { BrandMark } from '@/shared/ui/brand-mark';

type Props = { title: string; intro: string; children: ReactNode };

/** The one card of the signed-out forms: brand, heading, content. */
export const AuthCard = ({ title, intro, children }: Props) => (
  <main
    data-e2e="auth:main"
    className="flex w-full flex-1 flex-col justify-center px-gutter py-8 md:items-center md:py-16"
  >
    <div className="mx-auto w-full max-w-md animate-view-enter rounded-4xl border border-line bg-card p-6 shadow-popover motion-reduce:animate-none md:p-10 lg:p-12">
      <BrandMark className="mb-6 size-14" />
      <h1 className="text-4xl font-semibold leading-none tracking-tight">
        {title}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">{intro}</p>
      {children}
    </div>
  </main>
);
