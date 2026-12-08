import { describe, expect, it } from 'vitest';
import { APP_ROUTER } from '@/shared/router/routes';
import { activeNavKeyFromPathname } from '../domain/active-nav-key';

describe('active nav section', () => {
  it('marks the finance as finances', () => {
    expect(activeNavKeyFromPathname(APP_ROUTER.finance())).toBe('finances');
  });

  it('marks the dashboard as dashboard', () => {
    expect(activeNavKeyFromPathname(APP_ROUTER.dashboard())).toBe('dashboard');
  });

  it('marks every time view as time', () => {
    expect(activeNavKeyFromPathname(APP_ROUTER.timeWeek())).toBe('time');
  });

  it('marks the knowledge page as knowledge', () => {
    expect(activeNavKeyFromPathname(APP_ROUTER.knowledge())).toBe('knowledge');
  });

  it.each([APP_ROUTER.settings(), APP_ROUTER.notifications()])(
    'marks no section on %s',
    (path) => {
      expect(activeNavKeyFromPathname(path)).toBeNull();
    },
  );
});
