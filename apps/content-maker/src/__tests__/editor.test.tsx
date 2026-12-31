import { render, screen } from '@testing-library/react';
import { Main } from '@/modules/content-maker';

describe('content maker editor', () => {
  test('writer sees the demo document ready to edit', async () => {
    render(<Main />);

    expect(
      await screen.findByRole('heading', { name: 'Welcome' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('toolbar')).toBeInTheDocument();
  });
});
