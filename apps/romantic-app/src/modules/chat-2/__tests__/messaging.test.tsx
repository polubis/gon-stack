import { screen } from '@testing-library/react';
import {
  composer,
  messages,
  openLoadedChat,
  sendButton,
  thread,
  useBackendDice,
} from './render-chat';

const thinking = () => screen.queryByText('Assistant is thinking');

describe('sending a message', () => {
  it('cannot send blank text', async () => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.type(composer(), '   ');

    expect(sendButton()).toBeDisabled();
  });

  it('shows the message while the assistant thinks', async () => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.type(composer(), 'Plan on a budget');
    await user.click(sendButton());

    messages().getByText('Plan on a budget');
    expect(thinking()).toBeInTheDocument();
    expect(composer()).toHaveValue('');
    expect(composer()).toBeDisabled();
  });

  it.each([
    ['Plan on a budget', /Budget-friendly plan/],
    ['A gift for Friday', /Gift direction/],
    ['Surprise me', /Great direction/],
  ])('answers "%s"', async (prompt, reply) => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.type(composer(), prompt);
    await user.click(sendButton());

    await messages().findByText(reply);
    expect(thinking()).not.toBeInTheDocument();
    expect(thread('Date Night')).toHaveTextContent(reply);
  });

  it('sends with Ctrl and Enter only', async () => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.type(composer(), 'first{Enter}second');
    expect(composer()).toHaveValue('first\nsecond');
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(composer()).toHaveValue('');
    expect(thinking()).toBeInTheDocument();
  });

  it('pauses writing after a failed send', async () => {
    const backend = useBackendDice();
    const user = await openLoadedChat();
    await user.type(composer(), 'Are you there?');

    backend.failNext();
    await user.click(sendButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mock backend failure',
    );
    screen.getByText('Disconnected');
    expect(composer()).toBeDisabled();
    expect(thread('Date Night')).toHaveTextContent('Needs attention');
  });

  it('reconnects on retry', async () => {
    const backend = useBackendDice();
    const user = await openLoadedChat();
    await user.type(composer(), 'Are you there?');
    backend.failNext();
    await user.click(sendButton());
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    screen.getByText('Reconnecting…');

    await screen.findByText('Connected');
    expect(composer()).toBeEnabled();
    expect(thread('Date Night')).not.toHaveTextContent('Needs attention');
  });

  it('stays offline when the retry fails', async () => {
    const backend = useBackendDice();
    const user = await openLoadedChat();
    await user.type(composer(), 'Are you there?');
    backend.failNext();
    await user.click(sendButton());
    await screen.findByRole('alert');

    backend.failNext();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await screen.findByRole('alert');
    screen.getByText('Disconnected');
  });
});
