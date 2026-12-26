import { screen, within } from '@testing-library/react';
import {
  messages,
  openChat,
  openLoadedChat,
  thread,
  useBackendDice,
} from './render-chat';

const options = () =>
  within(screen.getByRole('listbox', { name: 'Thread list' })).queryAllByRole(
    'option',
  );

const search = () => screen.getByRole('textbox', { name: 'Search' });

describe('conversation threads', () => {
  it('announces loading before threads arrive', () => {
    useBackendDice();

    openChat();

    screen.getByText('Loading threads…');
    screen.getByText('Loading messages…');
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
  });

  it('opens the active conversation', async () => {
    useBackendDice();

    await openLoadedChat();

    screen.getByRole('heading', { name: 'Date Night Brainstorm' });
    messages().getByText(/Keep it low budget/);
    expect(options()).toHaveLength(4);
  });

  it('marks unread, syncing and broken threads', async () => {
    useBackendDice();

    await openLoadedChat();

    within(thread('Date Night')).getByText('2 New');
    within(thread('Weekend Escape')).getByText('Syncing…');
    within(thread('Anniversary Note')).getByText('Needs attention');
  });

  it('switches conversation and clears its unread count', async () => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.click(thread('Gift Ideas'));
    await user.click(thread('Date Night'));

    expect(screen.queryByText('2 New')).not.toBeInTheDocument();
    await user.click(thread('Gift Ideas'));
    screen.getByRole('heading', { name: 'Gift Ideas' });
    messages().getByText(/shortlist meaningful gifts/);
    expect(
      messages().queryByText(/Keep it low budget/),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['title', 'gift ide', 'Gift Ideas'],
    ['preview', 'CALM PLACE', 'Weekend Escape'],
  ])('searches by %s ignoring case', async (_, query, title) => {
    useBackendDice();
    const user = await openLoadedChat();

    await user.type(search(), query);

    expect(options()).toHaveLength(1);
    thread(title);
    screen.getByText('1 total');
  });

  it('restores the list when the search is cleared', async () => {
    useBackendDice();
    const user = await openLoadedChat();
    await user.type(search(), 'nothing matches');
    expect(options()).toHaveLength(0);

    await user.clear(search());

    expect(options()).toHaveLength(4);
  });

  it('recovers from a failed load', async () => {
    const backend = useBackendDice();
    backend.failNext();
    const user = openChat();
    await screen.findByText('Mock backend failure');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await screen.findByRole('button', { name: /Gift Ideas/ });
  });
});
