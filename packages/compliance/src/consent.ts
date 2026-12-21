import {
  grantedAgreements,
  readRecord,
  rejectedAgreements,
  writeRecord,
  type AgreementType,
  type Agreements,
  type StorageConfig,
} from './agreement.js';
import {
  buildStyles,
  themeVariable,
  type Theme,
  type ThemeToken,
} from './styles.js';

export type ConsentPart =
  | 'banner'
  | 'policy-link'
  | 'customize'
  | 'reject'
  | 'accept'
  | 'dismiss'
  | 'preferences'
  | 'back'
  | 'close'
  | 'reject-preferences'
  | 'save'
  | 'accept-preferences'
  | 'reopen'
  | 'toast'
  | 'toast-dismiss';

export type ConsentCopy<T extends AgreementType> = {
  banner: {
    title: string;
    description: string;
    policyLinkLabel: string;
    customize: string;
    reject: string;
    accept: string;
    /** Adds a close button that hides the banner without any decision. */
    dismissLabel?: string;
  };
  preferences: {
    title: string;
    description: string;
    save: string;
    /** Each optional action adds its button to the preferences footer. */
    back?: string;
    reject?: string;
    accept?: string;
    /** Adds a close button in the preferences header. */
    closeLabel?: string;
    /** Shown instead of a switch for the necessary type. */
    alwaysActive?: string;
    categories: Record<T, { title: string; description: string }>;
  };
  reopenLabel: string;
  /** Adds a transient confirmation after each saved decision. */
  saved?: { message: string; dismissLabel: string };
};

/** Lets the host app own where the preferences view lives (e.g. a URL modal stack). */
export type PreferencesRoute = {
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
  subscribe: (listener: () => void) => () => void;
};

export type ConsentConfig<T extends AgreementType> = {
  storage: StorageConfig<T>;
  copy: ConsentCopy<T>;
  privacyPolicyUrl: string;
  /** Prefix of every generated class, so styles never clash. Default `consent`. */
  prefix?: string;
  /** Never opens the banner on its own; the reopen trigger is always shown. */
  manual?: boolean;
  /**
   * false (default): blocking dialog, page behind inert, no way out without a choice.
   * true: floating banner that can be dismissed; preferences can be closed.
   */
  dismissible?: boolean;
  theme?: Theme;
  e2e?: Partial<Record<ConsentPart, string>>;
  route?: PreferencesRoute;
  /** Called with the stored choice on load and with every new decision. */
  onChange?: (agreements: Agreements<T>) => void;
  /** Types that cannot be un-loaded: withdrawing one that was granted reloads the page. */
  reloadOnWithdraw?: readonly T[];
  savedToastMs?: number;
};

export type ConsentHandle<T extends AgreementType> = {
  openPreferences: () => void;
  agreements: () => Agreements<T>;
  destroy: () => void;
};

type View = 'banner' | 'preferences' | null;

const SVG = {
  cookie:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const IDLE_TIMEOUT_MS = 2000;
const SAVED_TOAST_MS = 5000;
const STYLE_ID_PREFIX = 'consent-styles';

const whenBodyReady = (run: () => void) => {
  if (document.body) run();
  else document.addEventListener('DOMContentLoaded', run, { once: true });
};

const whenIdle = (run: () => void) => {
  if (typeof window.requestIdleCallback === 'function')
    window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS });
  else window.setTimeout(run, 0);
};

const installStyles = (prefix: string, css: string): (() => void) => {
  const id = `${STYLE_ID_PREFIX}-${prefix}`;

  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'adoptedStyleSheets' in document
  ) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      return () => {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
          (s) => s !== sheet,
        );
      };
    } catch {
      // Falls through to a <style> element.
    }
  }

  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.appendChild(style);
  return () => style.remove();
};

/**
 * Renders the consent UI (banner, preferences, reopen trigger, optional saved
 * toast) as plain DOM. Call once from a `<head>` script of the consumer app.
 */
export const consent = <T extends AgreementType>(
  config: ConsentConfig<T>,
): ConsentHandle<T> => {
  const prefix = config.prefix ?? 'consent';
  if (!/^[a-z][a-z0-9-]*$/.test(prefix))
    throw new Error(`consent: invalid class prefix "${prefix}"`);

  const { storage, copy, route } = config;
  const manual = config.manual ?? false;
  const dismissible = config.dismissible ?? false;
  const types = storage.types;
  const cls = (names: string) =>
    names
      .split(' ')
      .map((name) => `${prefix}-${name}`)
      .join(' ');

  let preferences: Agreements<T> = rejectedAgreements(types);
  let committed: Agreements<T> | null = null;
  let internalView: View = null;
  let dismissed = false;
  let toastTimer: number | undefined;
  let removeStyles: (() => void) | undefined;
  let root: HTMLElement | undefined;
  let cleanups: Array<() => void> = [];
  let destroyed = false;
  let ready = false;
  let wasOpen = false;
  let returnFocus: HTMLElement | null = null;

  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string | null,
    part?: ConsentPart,
    text?: string,
  ): HTMLElementTagNameMap[K] => {
    const node = document.createElement(tag);
    if (className) node.className = cls(className);
    const id = part ? config.e2e?.[part] : undefined;
    if (id) node.setAttribute('data-e2e', id);
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const button = (
    label: string,
    className: string,
    part: ConsentPart,
    onClick: () => void,
  ) => {
    const node = make('button', className, part, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  };

  const iconButton = (
    label: string,
    svg: string,
    className: string,
    part: ConsentPart,
    onClick: () => void,
  ) => {
    const node = make('button', className, part);
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.insertAdjacentHTML('beforeend', svg);
    node.addEventListener('click', onClick);
    return node;
  };

  const isPreferencesOpen = () =>
    route ? route.isOpen() : internalView === 'preferences';

  const currentView = (): View => {
    if (!ready) return null;
    if (isPreferencesOpen()) return 'preferences';
    if (internalView === 'banner') return 'banner';
    return null;
  };

  const emit = () => config.onChange?.({ ...(committed ?? preferences) });

  const build = () => {
    root = make('div', 'root');
    root.setAttribute('data-compliance-root', prefix);
    for (const [token, value] of Object.entries(config.theme ?? {}) as [
      ThemeToken,
      string,
    ][])
      root.style.setProperty(themeVariable(prefix, token), value);

    const overlay = make('div', 'overlay');
    overlay.hidden = true;

    const banner = make(
      'section',
      dismissible ? 'banner banner--floating' : 'banner',
      'banner',
    );
    banner.hidden = true;
    banner.tabIndex = -1;
    banner.setAttribute('role', dismissible ? 'region' : 'dialog');
    if (!dismissible) banner.setAttribute('aria-modal', 'true');
    const bannerTitle = make('h2', 'title', undefined, copy.banner.title);
    bannerTitle.id = `${prefix}-banner-title`;
    const bannerDescription = make(
      'p',
      'description',
      undefined,
      copy.banner.description,
    );
    bannerDescription.id = `${prefix}-banner-description`;
    banner.setAttribute('aria-labelledby', bannerTitle.id);
    if (!dismissible)
      banner.setAttribute('aria-describedby', bannerDescription.id);

    const bannerHeader = make('div', 'header');
    bannerHeader.append(bannerTitle);
    if (copy.banner.dismissLabel) {
      bannerHeader.append(
        iconButton(copy.banner.dismissLabel, SVG.x, 'close', 'dismiss', () => {
          dismissed = true;
          setInternalView(null);
        }),
      );
    }
    const policy = make(
      'a',
      'link',
      'policy-link',
      copy.banner.policyLinkLabel,
    );
    policy.href = config.privacyPolicyUrl;
    const bannerActions = make('div', 'actions');
    bannerActions.append(
      button(copy.banner.customize, 'button', 'customize', () =>
        openPreferences(),
      ),
      button(copy.banner.reject, 'button button--primary', 'reject', () =>
        commit(rejectedAgreements(types)),
      ),
      button(copy.banner.accept, 'button button--primary', 'accept', () =>
        commit(grantedAgreements(types)),
      ),
    );
    banner.append(bannerHeader, bannerDescription, policy, bannerActions);

    const prefs = make('section', 'preferences', 'preferences');
    prefs.hidden = true;
    prefs.tabIndex = -1;
    prefs.setAttribute('role', 'dialog');
    prefs.setAttribute('aria-modal', 'true');
    const prefsTitle = make('h2', 'title', undefined, copy.preferences.title);
    prefsTitle.id = `${prefix}-preferences-title`;
    const prefsDescription = make(
      'p',
      'description description--hidden',
      undefined,
      copy.preferences.description,
    );
    prefsDescription.id = `${prefix}-preferences-description`;
    prefs.setAttribute('aria-labelledby', prefsTitle.id);
    prefs.setAttribute('aria-describedby', prefsDescription.id);
    const prefsHeader = make('div', 'header');
    prefsHeader.append(prefsTitle);
    if (copy.preferences.closeLabel)
      prefsHeader.append(
        iconButton(copy.preferences.closeLabel, SVG.x, 'close', 'close', () =>
          closePreferences(),
        ),
      );

    const list = make('div', 'list');
    const switches = new Map<T, HTMLButtonElement>();
    for (const type of types) {
      const info = copy.preferences.categories[type];
      const row = make('div', 'category');
      const body = make('div', null);
      body.append(
        make('p', 'category-title', undefined, info.title),
        make('p', 'category-description', undefined, info.description),
      );
      row.append(body);
      if (type === 'necessary' && copy.preferences.alwaysActive) {
        row.append(
          make(
            'span',
            'always-active',
            undefined,
            copy.preferences.alwaysActive,
          ),
        );
      } else {
        const toggle = make('button', 'switch');
        toggle.type = 'button';
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-label', info.title);
        toggle.setAttribute('aria-checked', 'false');
        toggle.disabled = type === 'necessary';
        toggle.addEventListener('click', () => {
          if (type === 'necessary') return;
          preferences = { ...preferences, [type]: !preferences[type] };
          renderSwitches();
        });
        switches.set(type, toggle);
        row.append(toggle);
      }
      list.append(row);
    }

    const prefsActions = make('div', 'actions');
    if (copy.preferences.back)
      prefsActions.append(
        button(copy.preferences.back, 'button', 'back', () =>
          closePreferences(),
        ),
      );
    if (copy.preferences.reject)
      prefsActions.append(
        button(copy.preferences.reject, 'button', 'reject-preferences', () =>
          commit(rejectedAgreements(types)),
        ),
      );
    prefsActions.append(
      button(copy.preferences.save, 'button button--primary', 'save', () =>
        commit(preferences),
      ),
    );
    if (copy.preferences.accept)
      prefsActions.append(
        button(
          copy.preferences.accept,
          'button button--primary',
          'accept-preferences',
          () => commit(grantedAgreements(types)),
        ),
      );
    prefs.append(prefsHeader, prefsDescription, list, prefsActions);

    const reopen = iconButton(
      copy.reopenLabel,
      SVG.cookie,
      'reopen',
      'reopen',
      () => openPreferences(),
    );
    reopen.hidden = true;

    const toast = make('div', 'toast', 'toast');
    toast.hidden = true;
    toast.setAttribute('role', 'status');

    root.append(overlay, reopen, toast);
    document.body.append(root);

    // Mirrors the background-inerting a modal dialog applies, so assistive tech
    // cannot reach the page behind it.
    const inertTargets = Array.from(document.body.children).filter(
      (node) => node !== root,
    );
    const setBackgroundInert = (isInert: boolean) => {
      for (const node of inertTargets) {
        node.toggleAttribute('inert', isInert);
        if (isInert) node.setAttribute('aria-hidden', 'true');
        else node.removeAttribute('aria-hidden');
      }
    };

    const renderSwitches = () => {
      for (const [type, toggle] of switches)
        toggle.setAttribute(
          'aria-checked',
          String(type === 'necessary' ? true : preferences[type]),
        );
    };
    renderSwitchesRef = renderSwitches;

    const focusables = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => !node.hidden && !node.closest('[hidden]'),
      );

    const onKeydown = (event: KeyboardEvent) => {
      const view = currentView();
      const dialog =
        view === 'preferences'
          ? prefs
          : view === 'banner' && !dismissible
            ? banner
            : null;
      if (!dialog || !dialog.contains(event.target as Node)) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        if (dismissible && view === 'preferences') closePreferences();
        return;
      }
      if (event.key !== 'Tab') return;

      const items = focusables(dialog);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener('keydown', onKeydown);

    overlay.addEventListener('click', () => {
      if (dismissible && currentView() === 'preferences') closePreferences();
    });

    const mountView = (node: HTMLElement, mounted: boolean) => {
      node.hidden = !mounted;
      if (mounted && !node.isConnected) root?.insertBefore(node, reopen);
      if (!mounted && node.isConnected) node.remove();
    };

    renderRef = () => {
      const view = currentView();
      const isOpen = view !== null;
      const blocking =
        view === 'preferences' || (view === 'banner' && !dismissible);

      overlay.hidden = !blocking;
      // Only the open view is in the DOM, so its test ids stay unique.
      mountView(banner, view === 'banner');
      mountView(prefs, view === 'preferences');
      reopen.hidden = !((committed !== null || manual) && view === null);
      setBackgroundInert(blocking);
      renderSwitches();

      if (isOpen && !wasOpen) {
        returnFocus =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
      }
      if (isOpen && (!wasOpen || lastView !== view)) {
        const dialog = view === 'preferences' ? prefs : banner;
        if (blocking) (focusables(dialog)[0] ?? dialog).focus();
      }
      if (!isOpen && wasOpen && dismissible && returnFocus?.isConnected)
        returnFocus.focus();

      wasOpen = isOpen;
      lastView = view;
    };

    showToastRef = () => {
      if (!copy.saved) return;
      toast.replaceChildren(
        (() => {
          const icon = make('span', null);
          icon.insertAdjacentHTML('beforeend', SVG.check);
          return icon;
        })(),
        make('p', 'toast-message', undefined, copy.saved.message),
        iconButton(
          copy.saved.dismissLabel,
          SVG.x,
          'close',
          'toast-dismiss',
          () => {
            toast.hidden = true;
          },
        ),
      );
      toast.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, config.savedToastMs ?? SAVED_TOAST_MS);
    };

    cleanups.push(() => {
      window.clearTimeout(toastTimer);
      setBackgroundInert(false);
      root?.remove();
    });
  };

  let lastView: View = null;
  let renderRef: () => void = () => undefined;
  let renderSwitchesRef: () => void = () => undefined;
  let showToastRef: () => void = () => undefined;

  const render = () => renderRef();

  const setInternalView = (next: View) => {
    internalView = next;
    render();
  };

  const closedView = (): View =>
    committed !== null || manual || dismissed ? null : 'banner';

  function openPreferences() {
    preferences = { ...(committed ?? rejectedAgreements(types)) };
    renderSwitchesRef();
    if (route) route.open();
    internalView = 'preferences';
    render();
  }

  function closePreferences() {
    if (route) route.close();
    internalView = closedView();
    render();
  }

  const commit = (next: Agreements<T>) => {
    const withdrew = (config.reloadOnWithdraw ?? []).some(
      (type) => committed?.[type] === true && !next[type],
    );

    writeRecord(storage, next);
    committed = next;
    preferences = next;
    if (route) route.close();
    internalView = null;
    render();
    showToastRef();

    if (withdrew) {
      window.location.reload();
      return;
    }
    emit();
  };

  const reveal = () => {
    if (destroyed) return;
    const stored = readRecord(storage);
    if (stored) {
      committed = stored.preferences;
      preferences = stored.preferences;
    } else if (!manual) internalView = 'banner';

    ready = true;
    render();
    if (stored) emit();
  };

  whenBodyReady(() => {
    if (destroyed) return;
    removeStyles = installStyles(prefix, buildStyles(prefix));
    build();
    if (route)
      cleanups.push(
        route.subscribe(() => {
          // The route closed on its own (e.g. browser Back): fall back like a manual close.
          if (!route.isOpen() && internalView === 'preferences')
            internalView = closedView();
          render();
        }),
      );
    whenIdle(reveal);
  });

  return {
    openPreferences,
    agreements: () => ({ ...(committed ?? rejectedAgreements(types)) }),
    destroy: () => {
      destroyed = true;
      cleanups.forEach((fn) => fn());
      cleanups = [];
      removeStyles?.();
    },
  };
};
