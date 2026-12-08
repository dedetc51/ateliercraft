// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptySnapshot, type Snapshot } from './types';

vi.mock('@tauri-apps/api/core', () => ({
  isTauri: () => true,
  invoke: vi.fn(),
}));
vi.mock('@tauri-apps/api/event', () => ({
  listen: () => Promise.resolve(() => {}),
}));
vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({
    onCloseRequested: () => Promise.resolve(() => {}),
  }),
}));
vi.mock('./Viewport', () => ({
  Viewport: () => <div aria-label="Scène 3D de test" />,
}));
import { invoke } from '@tauri-apps/api/core';
import { App } from './App';
const mockInvoke = vi.mocked(invoke);
const snapshot: Snapshot = {
  project: {
    id: 'project',
    name: 'Bibliothèque',
    created_at: 1,
    modified_at: 1,
    panels: [
      {
        id: 'panel',
        name: 'Panneau 01',
        length_um: 720000,
        width_um: 560000,
        thickness_um: 18000,
      },
    ],
  },
  path: null,
  dirty: true,
  can_undo: false,
  can_redo: false,
};
beforeEach(() => {
  mockInvoke.mockReset();
  mockInvoke.mockResolvedValue(emptySnapshot);
});
afterEach(cleanup);
describe('desktop interface contract', () => {
  it('creates a project through Rust IPC and forwards decimal input unchanged', async () => {
    mockInvoke.mockImplementation(async (command) =>
      command === 'current_project' ? emptySnapshot : snapshot,
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
    fireEvent.click(screen.getByRole('button', { name: /Nouveau projet/ }));
    fireEvent.change(screen.getByLabelText('Nom du projet'), {
      target: { value: 'Bibliothèque' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Créer le projet/ }));
    await screen.findByText('Dimensions de fabrication');
    expect(mockInvoke).toHaveBeenCalledWith('new_project', {
      name: 'Bibliothèque',
      empty: true,
    });
    fireEvent.change(screen.getByLabelText(/Longueur/), {
      target: { value: '600,125' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Appliquer les dimensions' }),
    );
    await waitFor(() =>
      expect(mockInvoke).toHaveBeenCalledWith('resize_panel', {
        id: 'panel',
        length: '600,125',
        width: '560',
        thickness: '18',
      }),
    );
  });
  it('shows backend read errors without fabricating a project', async () => {
    mockInvoke.mockImplementation(async (command) => {
      if (command === 'open_project') throw new Error('Archive invalide');
      return emptySnapshot;
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Retrouver un projet/ }),
    );
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Archive invalide',
    );
    expect(screen.queryByText('Dimensions de fabrication')).toBeNull();
  });
  it('preserves the current project when an open dialog is cancelled', async () => {
    mockInvoke.mockResolvedValueOnce(snapshot).mockResolvedValue(null);
    mockInvoke.mockImplementation(async (command) =>
      command === 'current_project'
        ? snapshot
        : command === 'confirm_discard'
          ? true
          : null,
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
    await screen.findByRole('button', { name: /Reprendre le projet/ });
    fireEvent.click(
      screen.getByRole('button', { name: /Retrouver un projet/ }),
    );
    await waitFor(() =>
      expect(mockInvoke).toHaveBeenCalledWith('open_project', undefined),
    );
    expect(
      screen.getByRole('button', { name: /Reprendre le projet/ }),
    ).toBeTruthy();
  });
  it('changes and persists theme preference', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sombre' }));
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    );
    expect(localStorage.getItem('ateliercraft.theme')).toBe('dark');
  });
});
it('activates drawing tools without opening a dialog', async () => {
  const roomProject: Snapshot = {
    ...snapshot,
    project: {
      ...snapshot.project!,
      panels: [],
      room: { length_um: 4000000, width_um: 3000000, height_um: 2500000 },
      furniture: [],
    },
  };
  mockInvoke.mockResolvedValue(roomProject);
  render(<App />);
  const tool = screen.getByRole('button', { name: 'Dessiner un meuble' });
  await waitFor(() => expect(tool.hasAttribute('disabled')).toBe(false));
  fireEvent.click(tool);
  expect(tool.getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByLabelText('Hauteur de dessin du meuble')).toBeTruthy();
  expect(
    screen.getByRole('img', {
      name: 'Plan de dessin de la pièce et des meubles',
    }),
  ).toBeTruthy();
});
it('edits a selected cabinet in a docked properties box', async () => {
  const furniture = {
    id: 'cabinet',
    name: 'Caisson 1',
    width_um: 600000,
    height_um: 720000,
    depth_um: 560000,
    thickness_um: 18000,
    shelves: 2,
    position_um: [0, 0, 0] as [number, number, number],
  };
  mockInvoke.mockResolvedValue({
    ...snapshot,
    project: {
      ...snapshot.project!,
      room: { length_um: 4000000, width_um: 3000000, height_um: 2500000 },
      furniture: [furniture],
    },
  });
  render(<App />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Sélectionner Caisson 1' }),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.change(screen.getByLabelText('Nom du meuble'), {
    target: { value: 'Caisson modifié' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
  await waitFor(() =>
    expect(mockInvoke).toHaveBeenCalledWith('put_furniture', {
      input: {
        id: 'cabinet',
        name: 'Caisson modifié',
        width: '600',
        height: '720',
        depth: '560',
        thickness: '18',
        shelves: 2,
      },
    }),
  );
});
it('closes the properties of a cabinet removed by undo', async () => {
  const furniture = {
    id: 'cabinet',
    name: 'Caisson 1',
    width_um: 600000,
    height_um: 720000,
    depth_um: 560000,
    thickness_um: 18000,
    shelves: 2,
    position_um: [0, 0, 0] as [number, number, number],
  };
  mockInvoke.mockImplementation(async (command) =>
    command === 'history'
      ? { ...snapshot, project: { ...snapshot.project!, furniture: [] } }
      : {
          ...snapshot,
          can_undo: true,
          project: {
            ...snapshot.project!,
            room: { length_um: 4000000, width_um: 3000000, height_um: 2500000 },
            furniture: [furniture],
          },
        },
  );
  render(<App />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Sélectionner Caisson 1' }),
  );
  expect(screen.getByLabelText('Nom du meuble')).toBeTruthy();
  fireEvent.click(screen.getByTitle('Annuler'));
  await waitFor(() =>
    expect(screen.queryByLabelText('Nom du meuble')).toBeNull(),
  );
});
