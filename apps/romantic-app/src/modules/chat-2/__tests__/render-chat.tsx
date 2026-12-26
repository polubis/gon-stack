import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Module } from '@/core/modules/chat';

/**
 * The chat backend is an in-app mock that fails at random, so the dice are
 * fixed: `failNext` makes exactly the next backend answer fail.
 */
export const useBackendDice = () => {
  const dice = vi.spyOn(Math, 'random').mockReturnValue(0.99);
  onTestFinished(() => dice.mockRestore());

  return { failNext: () => dice.mockReturnValueOnce(0) };
};

export const openChat = () => {
  const user = userEvent.setup();
  render(<Module />);

  return user;
};

export const openLoadedChat = async () => {
  const user = openChat();
  await screen.findByRole('button', { name: /Gift Ideas/ });

  return user;
};

export const thread = (title: string) =>
  screen.getByRole('button', { name: new RegExp(title) });

export const messages = () => within(screen.getByLabelText('Messages'));

export const composer = () =>
  screen.getByRole('textbox', { name: 'Message input' });

export const sendButton = () =>
  screen.getByRole('button', { name: 'Send message' });
