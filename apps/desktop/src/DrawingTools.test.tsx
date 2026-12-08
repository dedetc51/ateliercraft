// @vitest-environment happy-dom
import { useState } from 'react';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  DrawingPlan,
  DrawingToolbox,
  defaultDrawingOptions,
} from './DrawingTools';
import type { Project } from './types';
afterEach(cleanup);
const project: Project = {
  id: 'project',
  name: 'Dessin',
  created_at: 1,
  modified_at: 1,
  panels: [],
  room: { length_um: 4000000, width_um: 3000000, height_um: 2500000 },
  furniture: [],
};
function mapSvg() {
  const svg = screen.getByRole('img', {
    name: 'Plan de dessin de la pièce et des meubles',
  });
  Object.defineProperty(svg, 'getScreenCTM', {
    value: () => ({ inverse: () => ({}) }),
  });
  Object.defineProperty(svg, 'createSVGPoint', {
    value: () => ({
      x: 0,
      y: 0,
      matrixTransform() {
        return { x: this.x, y: this.y };
      },
    }),
  });
  return svg;
}
it('sends two plan points to Rust without computing manufacturing dimensions', async () => {
  const draw = vi.fn().mockResolvedValue(true);
  render(
    <DrawingPlan
      project={project}
      tool="cabinet"
      options={{ ...defaultDrawingOptions, height: '720' }}
      disabled={false}
      selected={null}
      onSelect={vi.fn()}
      onDraw={draw}
      onTool={vi.fn()}
      onConfigureRoom={vi.fn()}
    />,
  );
  const svg = mapSvg();
  fireEvent.pointerUp(svg, { button: 0, clientX: 200, clientY: 100 });
  expect(draw).not.toHaveBeenCalled();
  fireEvent.pointerUp(svg, { button: 0, clientX: 800, clientY: 660 });
  await waitFor(() =>
    expect(draw).toHaveBeenCalledWith({
      kind: 'cabinet',
      start_um: [200000, 100000],
      end_um: [800000, 660000],
      height: '720',
      thickness: '18',
      shelves: 2,
      snap_um: 10000,
    }),
  );
  expect(screen.queryByRole('button', { name: 'Annuler le tracé' })).toBeNull();
});
it('Escape discards the first corner and rejected strokes stay available for correction', async () => {
  const draw = vi.fn().mockResolvedValue(false);
  render(
    <DrawingPlan
      project={project}
      tool="panel"
      options={defaultDrawingOptions}
      disabled={false}
      selected={null}
      onSelect={vi.fn()}
      onDraw={draw}
      onTool={vi.fn()}
      onConfigureRoom={vi.fn()}
    />,
  );
  const svg = mapSvg();
  fireEvent.pointerUp(svg, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.pointerUp(svg, { button: 0, clientX: 300, clientY: 300 });
  expect(draw).not.toHaveBeenCalled();
  fireEvent.pointerUp(svg, { button: 0, clientX: 400, clientY: 500 });
  await screen.findByText(/Le tracé a été refusé/);
  expect(screen.getByRole('button', { name: 'Annuler le tracé' })).toBeTruthy();
});
it('selection does not draw and creation tools require a room', () => {
  const onSelect = vi.fn(),
    draw = vi.fn();
  render(
    <DrawingPlan
      project={{
        ...project,
        panels: [
          {
            id: 'p',
            name: 'Panneau',
            length_um: 600000,
            width_um: 500000,
            thickness_um: 18000,
          },
        ],
      }}
      tool="select"
      options={defaultDrawingOptions}
      disabled={false}
      selected={null}
      onSelect={onSelect}
      onDraw={draw}
      onTool={vi.fn()}
      onConfigureRoom={vi.fn()}
    />,
  );
  fireEvent.keyDown(
    screen.getByRole('button', { name: 'Sélectionner Panneau' }),
    { key: 'Enter' },
  );
  expect(onSelect).toHaveBeenCalledWith('p');
  expect(draw).not.toHaveBeenCalled();
  cleanup();
  render(
    <DrawingToolbox
      tool="room"
      onTool={vi.fn()}
      options={defaultDrawingOptions}
      onOptions={vi.fn()}
      disabled={false}
      hasRoom={false}
    />,
  );
  expect(
    screen
      .getByRole('button', { name: 'Dessiner un meuble' })
      .hasAttribute('disabled'),
  ).toBe(true);
});
it('drawing height edits are kept as decimal text', () => {
  function Harness() {
    const [options, setOptions] = useState(defaultDrawingOptions);
    return (
      <DrawingToolbox
        tool="cabinet"
        onTool={vi.fn()}
        options={options}
        onOptions={setOptions}
        disabled={false}
        hasRoom
      />
    );
  }
  render(<Harness />);
  const input = screen.getByLabelText(
    'Hauteur de dessin du meuble',
  ) as HTMLInputElement;
  fireEvent.change(input, { target: { value: '720,125' } });
  expect(input.value).toBe('720,125');
});
