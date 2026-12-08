// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('@tauri-apps/api/core', () => ({
  isTauri: () => true,
  invoke: vi.fn(),
}));
vi.mock('@tauri-apps/api/event', () => ({
  listen: () => Promise.resolve(() => {}),
}));
import { invoke } from '@tauri-apps/api/core';
import { LogsPage, UpdatesPanel } from './Support';
const mock = vi.mocked(invoke);
beforeEach(() => mock.mockReset());
afterEach(cleanup);
it('checks manually and waits for a download action', async () => {
  mock.mockResolvedValue({
    current: '0.1.1-alpha.1',
    version: '0.1.1-alpha.2',
    notes: 'Corrections',
    size: 100,
    message: 'Mise à jour disponible',
  });
  render(<UpdatesPanel />);
  expect(mock).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole('button', { name: 'Rechercher une mise à jour' }),
  );
  await screen.findByText('Corrections');
  expect(mock).not.toHaveBeenCalledWith('download_update');
  fireEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
  expect(mock).not.toHaveBeenCalledWith('download_update');
});
it('shows a cancelled download without claiming success', async () => {
  mock
    .mockResolvedValueOnce({
      current: '0.1',
      version: '0.2',
      notes: 'Notes',
      size: 100,
      message: 'Disponible',
    })
    .mockResolvedValue(false);
  render(<UpdatesPanel />);
  fireEvent.click(
    screen.getByRole('button', { name: 'Rechercher une mise à jour' }),
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Télécharger…' }));
  await screen.findByText('Téléchargement annulé.');
});
it('loads diagnostic logs, filters and exports on request', async () => {
  mock
    .mockResolvedValueOnce({
      text: '{"level":"INFO","code":"app.started"}\n{"level":"ERROR","code":"update.check.failed"}',
      version: '0.1.1-alpha.1',
      platform: 'windows / x86_64',
    })
    .mockResolvedValue(true);
  render(<LogsPage />);
  await screen.findByText(/update.check.failed/);
  fireEvent.change(screen.getByRole('combobox'), {
    target: { value: 'ERROR' },
  });
  expect(screen.getByText(/update.check.failed/).textContent).not.toContain(
    'app.started',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Exporter le diagnostic…' }),
  );
  await waitFor(() => expect(mock).toHaveBeenCalledWith('export_logs'));
});
