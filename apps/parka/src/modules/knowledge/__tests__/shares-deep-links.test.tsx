import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { share, sharesApi } from './shares-backend';

describe('sharing: deep links', () => {
  it('restores the list from the URL after a reload', async () => {
    sharesApi.rows = [share()];
    renderKnowledge('?modal=shares');

    expect(
      await screen.findByRole('dialog', { name: 'Udostępnione' }),
    ).toBeVisible();
    expect(
      await screen.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    ).toBeVisible();
  });

  it('drops the edit form of a link that does not exist', async () => {
    sharesApi.rows = [share()];
    renderKnowledge('?modal=share-edit:ghost');

    await waitFor(() =>
      expect(
        new URLSearchParams(window.location.search).getAll('modal'),
      ).toEqual([]),
    );
    expect(screen.queryByRole('dialog', { name: 'Edytuj link' })).toBeNull();
  });
});
