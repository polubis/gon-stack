import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { appConfig } from '../configuration/constraints';

type NavLink = { label: string; href: string; external?: true };

const navLinks: NavLink[] = [
  { label: 'FAQ', href: `#${appConfig.faqSection.id}` },
  {
    label: 'Kontakt',
    href: appConfig.contactSection.linkedInLink,
    external: true,
  },
  { label: 'Materiały', href: `#${appConfig.materialsSection.id}` },
  { label: 'O mnie', href: `#${appConfig.aboutSection.id}` },
  { label: 'Opinie', href: `#${appConfig.opinionsSection.id}` },
  { label: 'Plany', href: `#${appConfig.plansSection.id}` },
  { label: 'Specjalizacje', href: `#${appConfig.specializationsSection.id}` },
];

const LayoutNavigation = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  const closeAndReturnFocus = () => {
    // The toggle stays inert until the menu effect is cleaned up.
    flushSync(() => setMobileOpen(false));
    openButtonRef.current?.focus();
  };

  useEffect(() => {
    const menu = menuRef.current;
    if (!mobileOpen || !menu) return;

    // Page behind the menu only: cookie layer lives outside and stays usable.
    // A modal <dialog> would block it too.
    const background = Array.from(menu.parentElement?.children ?? []).filter(
      (element) => element !== menu,
    );
    background.forEach((element) => element.setAttribute('inert', ''));

    closeButtonRef.current?.focus();

    const closeOnEscape = (event: KeyboardEvent) => {
      // Overlays above the menu (cookie dialog) claim Escape for themselves.
      if (event.key !== 'Escape' || event.defaultPrevented) return;

      closeAndReturnFocus();
    };

    // Desktop layout hides the menu: close it, or the page stays inert.
    const closeWhenHidden = () => {
      if (getComputedStyle(menu).display === 'none') setMobileOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeWhenHidden);

    return () => {
      background.forEach((element) => element.removeAttribute('inert'));
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeWhenHidden);
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className="h-16 mbl:h-18 tbt:h-20 ltp:pt-6 ltp:pb-4 sticky z-[var(--z-layout-navigation)] top-0 backdrop-blur-[24px] bg-[#000100]/10 border-b-2 border-black"
        aria-label="Główna nawigacja"
      >
        <nav className="fluid flex items-center h-full">
          <a title="Strona główna" href="/">
            <img src="/logo.svg" className="size-12" role="img" alt="Logo" />
          </a>

          <ul className="gap-6 ltp:gap-7 ml-auto ltp:flex hidden">
            {navLinks.map(({ label, href, external }) => (
              <li key={label}>
                <a
                  className="text-regular hover:text-white transition-colors font-400 duration-300 ease-in-out"
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>

          <a
            className="primary-button text-center px-6 py-2.5 ml-10 ltp:inline hidden"
            href={`#${appConfig.contactSection.id}`}
          >
            Umów konsultację
          </a>

          <button
            ref={openButtonRef}
            className="ml-auto ltp:hidden cursor-pointer bg-transparent border-0 p-0 text-current"
            data-e2e="home:menu-open"
            aria-label="Otwórz menu"
            onClick={() => setMobileOpen(true)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          </button>
        </nav>
      </header>

      {mobileOpen && (
        <nav
          ref={menuRef}
          className="fixed grid grid-rows-[auto_1fr] inset-0 z-[var(--z-layout-mobile-navigation)] backdrop-blur-[24px] bg-[#000100]/10 ltp:hidden animate-in fade-in-0 duration-200"
          data-e2e="home:mobile-menu"
          aria-label="Nawigacja mobilna"
        >
          <div className="h-16 mbl:h-18 tbt:h-20 flex items-center justify-end px-4 mbl:px-6 tbt:px-10">
            <button
              ref={closeButtonRef}
              className="cursor-pointer bg-transparent border-0 p-0 text-current"
              aria-label="Zamknij menu"
              title="Zamknij menu"
              onClick={closeAndReturnFocus}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-col items-center justify-center">
            <ul className="space-y-4">
              {navLinks.map(({ label, href, external }, i) => (
                <li
                  key={label}
                  className="text-center animate-jump-top-bottom opacity-0"
                  style={{ animationDelay: `${(i + 1) * 100}ms` }}
                >
                  <a
                    className="hover:text-white font-500 text-h4"
                    href={href}
                    {...(external
                      ? { target: '_blank', rel: 'noreferrer' }
                      : {})}
                    onClick={
                      external
                        ? closeAndReturnFocus
                        : () => setMobileOpen(false)
                    }
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              className="primary-button text-center px-6 py-2.5 mt-10 animate-jump-top-bottom opacity-0 delay-800"
              href={`#${appConfig.contactSection.id}`}
              onClick={() => setMobileOpen(false)}
            >
              Umów konsultację
            </a>
          </div>
        </nav>
      )}
    </>
  );
};

export { LayoutNavigation };
