import type userEvent from '@testing-library/user-event';
import { fireEvent, screen, within } from '@testing-library/react';

export const pickFromMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
  item: string,
  title = 'Umówić dentystę',
) => {
  await user.click(
    await list.findByRole('button', { name: `Więcej: ${title}` }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: `${item}: ${title}` }),
  );
};

export const moveFromMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
  choice: RegExp | string,
  day?: string,
  title = 'Umówić dentystę',
) => {
  await user.click(
    await list.findByRole('button', { name: `Więcej: ${title}` }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: `Przenieś: ${title}` }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: /Przenieść/ }),
  );
  await user.click(dialog.getByRole('radio', { name: choice }));
  if (day !== undefined)
    fireEvent.change(dialog.getByLabelText('Wybrany dzień'), {
      target: { value: day },
    });
  await user.click(dialog.getByRole('button', { name: 'Przenieś' }));
};
