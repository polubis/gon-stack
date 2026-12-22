import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { COLORS } from '../configuration/constraints';
import { ColorPicker } from '../presentation/color-picker';
import { IconPicker } from '../presentation/icon-picker';

const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });

const openColors = async (
  value: string = COLORS[0],
  custom: string | null = null,
) => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<ColorPicker value={value} custom={custom} onChange={onChange} />);
  await user.click(screen.getByRole('button', { name: /Kolor/ }));
  return { user, onChange };
};

const openIcons = async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<IconPicker value="cart" color="#0f7a4f" onChange={onChange} />);
  await user.click(screen.getByRole('button', { name: /Ikona/ }));
  return { user, onChange };
};

const search = () => screen.getByRole('searchbox', { name: 'Szukaj ikony' });
const group = (name: string) =>
  within(screen.getByRole('group', { name: 'Grupy ikon' })).getByRole(
    'button',
    { name },
  );

describe('color picker', () => {
  it('picks a color and closes the list', async () => {
    const { user, onChange } = await openColors();

    await user.click(button(`Kolor ${COLORS[1]}`));

    expect(onChange).toHaveBeenCalledWith(COLORS[1]);
    expect(queryButton(`Kolor ${COLORS[2]}`)).toBeNull();
  });

  it('marks the current color as pressed', async () => {
    await openColors(COLORS[1]);

    expect(button(`Kolor ${COLORS[1]}`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(button(`Kolor ${COLORS[0]}`)).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('offers a custom color the category already has', async () => {
    await openColors('#123456', '#123456');

    expect(button('Kolor #123456')).toBeInTheDocument();
  });
});

describe('icon picker', () => {
  it('finds an icon by its label and picks it', async () => {
    const { user, onChange } = await openIcons();

    await user.type(search(), 'kino');
    await user.click(button('Kino'));

    expect(onChange).toHaveBeenCalledWith('film');
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('searches without caring about Polish letters or case', async () => {
    const { user } = await openIcons();

    await user.type(search(), 'LAZIENKA');

    expect(button('Łazienka')).toBeInTheDocument();
    expect(queryButton('Kino')).toBeNull();
  });

  it('marks the current icon as pressed', async () => {
    await openIcons();

    expect(button('Zakupy spożywcze')).toHaveAttribute('aria-pressed', 'true');
  });

  it('narrows the icons to a group and widens back', async () => {
    const { user } = await openIcons();

    await user.click(group('Jedzenie'));
    expect(group('Jedzenie')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Kawa')).toBeInTheDocument();
    expect(queryButton('Łazienka')).toBeNull();

    await user.click(group('Wszystkie'));
    expect(button('Łazienka')).toBeInTheDocument();
  });

  it('searches only inside the chosen group', async () => {
    const { user } = await openIcons();
    await user.click(group('Jedzenie'));

    await user.type(search(), 'kino');

    expect(
      screen.getByRole('heading', { name: 'Brak ikon' }),
    ).toBeInTheDocument();
  });

  it('says what was not found', async () => {
    const { user } = await openIcons();

    await user.type(search(), ' zzzz ');

    expect(
      screen.getByText('Brak ikon pasujących do „zzzz”.'),
    ).toBeInTheDocument();
  });

  it('brings every icon back after clearing an empty search', async () => {
    const { user } = await openIcons();
    await user.click(group('Dom'));
    await user.type(search(), 'zzzz');

    await user.click(button('Wyczyść wyszukiwanie'));

    expect(search()).toHaveValue('');
    expect(group('Wszystkie')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Kino')).toBeInTheDocument();
  });

  it('starts with an empty search every time it opens', async () => {
    const { user } = await openIcons();
    await user.type(search(), 'kino');
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /Ikona/ }));

    expect(search()).toHaveValue('');
  });
});
