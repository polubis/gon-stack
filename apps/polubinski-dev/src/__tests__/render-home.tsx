import { render } from '@testing-library/react';
import type { ReactNode } from 'react';

import { Provider } from '@/modules/home/presentation/context';
import type { MainProps } from '@/modules/home/presentation/main';

export const renderInHome = (ui: ReactNode, data: Partial<MainProps> = {}) =>
  render(
    <Provider
      value={{
        testimonials: [],
        articles: [],
        scoreStats: null,
        ...data,
      }}
    >
      {ui}
    </Provider>,
  );
