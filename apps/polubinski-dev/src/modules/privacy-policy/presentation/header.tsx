import { ArrowLeft } from 'lucide-react';
import { copy } from './copy';

export const Header = () => (
  <header className="fluid pt-4">
    <div className="flex items-center gap-4 rounded-3xl border border-line bg-card px-4 py-3 mbl:px-6">
      <a href="/" title="Strona główna" className="shrink-0">
        <img src="/logo.svg" className="size-10" alt="" />
      </a>
      <a
        href="/"
        className="ml-auto flex items-center gap-2 text-regular font-400 text-foreground-secondary transition-colors duration-300 ease-in-out hover:text-white"
      >
        <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
        {copy.header.back}
      </a>
    </div>
  </header>
);
