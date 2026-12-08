import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  MousePointer2,
  Square,
  Box,
  Armchair,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layers3,
} from 'lucide-react';
import { displayMm, type Project } from './types';
export type DrawingTool = 'select' | 'room' | 'panel' | 'cabinet';
export interface DrawingOptions {
  height: string;
  thickness: string;
  shelves: string;
  snap: boolean;
}
export const defaultDrawingOptions: DrawingOptions = {
  height: '2500',
  thickness: '18',
  shelves: '2',
  snap: true,
};
export function DrawingToolbox({
  tool,
  onTool,
  options,
  onOptions,
  disabled,
  hasRoom,
}: {
  tool: DrawingTool;
  onTool: (tool: DrawingTool) => void;
  options: DrawingOptions;
  onOptions: (options: DrawingOptions) => void;
  disabled: boolean;
  hasRoom: boolean;
}) {
  const tools = [
    { id: 'select', title: 'Sélection', icon: MousePointer2, shortcut: 'V' },
    { id: 'room', title: 'Dessiner la pièce', icon: Square, shortcut: 'R' },
    { id: 'panel', title: 'Dessiner un panneau', icon: Box, shortcut: 'P' },
    {
      id: 'cabinet',
      title: 'Dessiner un meuble',
      icon: Armchair,
      shortcut: 'C',
    },
  ] as const;
  return (
    <aside className="drawing-toolbox" aria-label="Boîte à outils de dessin">
      <div className="toolbox-caption">
        <Layers3 size={16} />
        DESSIN
      </div>
      <div role="toolbar" aria-label="Outils de dessin">
        {tools.map(({ id, title, icon: Icon, shortcut }) => (
          <button
            key={id}
            type="button"
            title={`${title} (${shortcut})`}
            aria-label={title}
            aria-pressed={tool === id}
            disabled={
              disabled || ((id === 'panel' || id === 'cabinet') && !hasRoom)
            }
            onClick={() => onTool(id)}
          >
            <Icon size={20} />
            <span>{title}</span>
            <kbd>{shortcut}</kbd>
          </button>
        ))}
      </div>
      <div className="tool-options">
        <strong>
          {tool === 'select'
            ? 'Sélection et modification'
            : tool === 'room'
              ? 'Rectangle de la pièce'
              : tool === 'panel'
                ? 'Panneau horizontal'
                : 'Caisson rectangulaire'}
        </strong>
        <p>
          {tool === 'select'
            ? 'Cliquez sur un meuble ou un panneau pour modifier ses propriétés.'
            : 'Cliquez le premier coin puis le coin opposé dans le plan. Échap annule le trait.'}
        </p>
        {tool !== 'select' && (
          <>
            {tool !== 'panel' && (
              <label>
                {tool === 'room' ? 'Hauteur sous plafond' : 'Hauteur du meuble'}
                <div>
                  <input
                    aria-label={
                      tool === 'room'
                        ? 'Hauteur de dessin de la pièce'
                        : 'Hauteur de dessin du meuble'
                    }
                    inputMode="decimal"
                    value={options.height}
                    onChange={(event) =>
                      onOptions({ ...options, height: event.target.value })
                    }
                    disabled={disabled}
                  />
                  <span>mm</span>
                </div>
              </label>
            )}
            {tool !== 'room' && (
              <label>
                Épaisseur des panneaux
                <div>
                  <input
                    aria-label="Épaisseur de dessin"
                    inputMode="decimal"
                    value={options.thickness}
                    onChange={(event) =>
                      onOptions({ ...options, thickness: event.target.value })
                    }
                    disabled={disabled}
                  />
                  <span>mm</span>
                </div>
              </label>
            )}
            {tool === 'cabinet' && (
              <label>
                Étagères
                <input
                  aria-label="Étagères du meuble dessiné"
                  type="number"
                  min="0"
                  max="100"
                  value={options.shelves}
                  onChange={(event) =>
                    onOptions({ ...options, shelves: event.target.value })
                  }
                  disabled={disabled}
                />
              </label>
            )}
            <label className="snap-option">
              <input
                type="checkbox"
                checked={options.snap}
                onChange={(event) =>
                  onOptions({ ...options, snap: event.target.checked })
                }
                disabled={disabled}
              />
              Accrochage 10 mm
            </label>
            {tool === 'room' && (
              <p>
                Le rectangle définit les dimensions de la pièce active. Son coin
                supérieur gauche devient l’origine (0, 0). Les meubles existants
                sont conservés si la nouvelle pièce les contient.
              </p>
            )}
            {tool === 'cabinet' && (
              <p>
                Caisson à joues pleines, dessus et dessous entre les joues, sans
                fond ni portes.
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
type Point = [number, number];
export interface RectangleStroke {
  kind: Exclude<DrawingTool, 'select'>;
  start_um: Point;
  end_um: Point;
  height: string;
  thickness: string;
  shelves: number;
  snap_um: number;
}
export function DrawingPlan({
  project,
  tool,
  options,
  disabled,
  selected,
  onSelect,
  onDraw,
  onTool,
  onConfigureRoom,
}: {
  project: Project;
  tool: DrawingTool;
  options: DrawingOptions;
  disabled: boolean;
  selected: string | null;
  onSelect: (id: string) => void;
  onDraw: (stroke: RectangleStroke) => Promise<boolean>;
  onTool: (tool: DrawingTool) => void;
  onConfigureRoom: () => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [start, setStart] = useState<Point | null>(null),
    [cursor, setCursor] = useState<Point | null>(null),
    [zoom, setZoom] = useState(1);
  const span =
    Math.max(
      project.room?.length_um ?? 6000000,
      project.room?.width_um ?? 4000000,
      1000000,
    ) / 1000;
  const padding = span * 0.12;
  const extent = (span + 2 * padding) / zoom;
  const [localError, setLocalError] = useState('');
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStart(null);
        setCursor(null);
        setLocalError('');
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  const point = (event: PointerEvent<SVGSVGElement>): Point | null => {
    const svg = svgRef.current,
      matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    // Map display coordinates only. Exact dimensions, snapping and constraints are computed by Rust.
    const screen = svg.createSVGPoint();
    screen.x = event.clientX;
    screen.y = event.clientY;
    const world = screen.matrixTransform(matrix.inverse());
    return [Math.round(world.x * 1000), Math.round(world.y * 1000)];
  };
  const click = async (event: PointerEvent<SVGSVGElement>) => {
    if (disabled || event.button !== 0 || tool === 'select') return;
    const position = point(event);
    if (!position) return;
    if (position.some((value) => value < 0)) {
      setLocalError('Dessinez dans la zone positive à partir des axes.');
      return;
    }
    setLocalError('');
    if (!start) {
      setStart(position);
      setCursor(position);
      return;
    }
    if (
      !Number.isInteger(Number(options.shelves)) ||
      Number(options.shelves) < 0
    ) {
      setLocalError('Nombre d’étagères invalide.');
      return;
    }
    const accepted = await onDraw({
      kind: tool,
      start_um: start,
      end_um: position,
      height: options.height,
      thickness: options.thickness,
      shelves: Number(options.shelves),
      snap_um: options.snap ? 10000 : 1,
    });
    if (accepted) {
      setStart(null);
      setCursor(null);
    } else {
      setLocalError(
        'Le tracé a été refusé. Corrigez le second coin ou annulez avec Échap.',
      );
    }
  };
  const room = project.room;
  const preview =
    start && cursor
      ? {
          x: Math.min(start[0], cursor[0]) / 1000,
          y: Math.min(start[1], cursor[1]) / 1000,
          width: Math.abs(start[0] - cursor[0]) / 1000,
          height: Math.abs(start[1] - cursor[1]) / 1000,
        }
      : null;
  const select = (id: string) => {
    if (tool === 'select' && !disabled) onSelect(id);
  };
  return (
    <div className="drawing-plan">
      <div
        className="plan-view-controls"
        role="toolbar"
        aria-label="Navigation du plan"
      >
        <button
          title="Zoom avant"
          aria-label="Zoom avant"
          onClick={() => setZoom((z) => Math.min(4, z * 1.25))}
        >
          <ZoomIn size={17} />
        </button>
        <button
          title="Zoom arrière"
          aria-label="Zoom arrière"
          onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))}
        >
          <ZoomOut size={17} />
        </button>
        <button
          title="Cadrer le plan"
          aria-label="Cadrer le plan"
          onClick={() => setZoom(1)}
        >
          <Maximize2 size={17} />
        </button>
      </div>
      <svg
        ref={svgRef}
        className={tool === 'select' ? 'floor-plan' : 'floor-plan drawing'}
        viewBox={`${-padding} ${-padding} ${extent} ${extent}`}
        role="img"
        aria-label="Plan de dessin de la pièce et des meubles"
        onPointerUp={(event) => void click(event)}
        onPointerMove={(event) => {
          if (start) setCursor(point(event));
        }}
      >
        <defs>
          <pattern
            id="drawing-grid"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 100 0 L 0 0 0 100"
              fill="none"
              className="plan-grid-line"
              vectorEffect="non-scaling-stroke"
            />
          </pattern>
        </defs>
        <rect
          x={-padding}
          y={-padding}
          width={extent}
          height={extent}
          fill="url(#drawing-grid)"
        />
        <path
          d={`M 0 ${extent} V 0 H ${extent}`}
          className="plan-axis"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
        {room && (
          <>
            <rect
              x="0"
              y="0"
              width={room.length_um / 1000}
              height={room.width_um / 1000}
              className="plan-room"
              vectorEffect="non-scaling-stroke"
              onClick={(event) => {
                if (tool === 'select') {
                  event.stopPropagation();
                  onConfigureRoom();
                }
              }}
            />
            <text
              x={room.length_um / 2000}
              y={-span * 0.025}
              textAnchor="middle"
              className="plan-dimension"
              fontSize={span * 0.022}
            >
              {displayMm(room.length_um)} mm
            </text>
            <text
              x={span * 0.02}
              y={room.width_um / 1000 + span * 0.045}
              className="plan-dimension"
              fontSize={span * 0.022}
            >
              {displayMm(room.width_um)} mm · H {displayMm(room.height_um)} mm
            </text>
          </>
        )}
        {project.panels
          .filter((p) => !p.furniture_id)
          .map((panel) => {
            const width =
              (panel.orientation === 'vertical'
                ? panel.thickness_um
                : panel.length_um) / 1000;
            const depth = panel.width_um / 1000;
            const position = panel.position_um ?? [0, 0, 0];
            const x = position[0] === 0 ? 0 : position[0] / 1000 - width / 2;
            const z = position[2] === 0 ? 0 : position[2] / 1000 - depth / 2;
            return (
              <rect
                key={panel.id}
                x={x}
                y={z}
                width={width}
                height={depth}
                className={
                  selected === panel.id ? 'plan-panel chosen' : 'plan-panel'
                }
                vectorEffect="non-scaling-stroke"
                tabIndex={tool === 'select' ? 0 : -1}
                role="button"
                aria-label={`Sélectionner ${panel.name}`}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    select(panel.id);
                  }
                }}
                onClick={(event) => {
                  if (tool === 'select') {
                    event.stopPropagation();
                    select(panel.id);
                  }
                }}
              />
            );
          })}
        {project.furniture?.map((furniture) => (
          <g
            key={furniture.id}
            className={
              selected === furniture.id
                ? 'plan-furniture chosen'
                : 'plan-furniture'
            }
            tabIndex={tool === 'select' ? 0 : -1}
            role="button"
            aria-label={`Sélectionner ${furniture.name}`}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                select(furniture.id);
              }
            }}
            onClick={(event) => {
              if (tool === 'select') {
                event.stopPropagation();
                select(furniture.id);
              }
            }}
          >
            <rect
              x={furniture.position_um[0] / 1000}
              y={furniture.position_um[2] / 1000}
              width={furniture.width_um / 1000}
              height={furniture.depth_um / 1000}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={furniture.position_um[0] / 1000 + furniture.width_um / 2000}
              y={furniture.position_um[2] / 1000 + furniture.depth_um / 2000}
              fontSize={span * 0.018}
              textAnchor="middle"
            >
              {furniture.name}
            </text>
          </g>
        ))}
        {preview && (
          <rect
            {...preview}
            className="plan-preview"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {start && (
          <circle
            cx={start[0] / 1000}
            cy={start[1] / 1000}
            r={span * 0.005}
            className="plan-start"
          />
        )}
      </svg>
      <div className="plan-instruction" role="status">
        {localError ||
          (tool === 'select'
            ? 'Sélectionnez un objet pour modifier ses propriétés.'
            : start
              ? 'Second coin : cliquez pour terminer. Échap pour annuler.'
              : 'Premier coin : cliquez dans le plan.')}
      </div>
      {start && (
        <button
          className="button secondary cancel-stroke"
          onClick={() => {
            setStart(null);
            setCursor(null);
            setLocalError('');
          }}
        >
          Annuler le tracé
        </button>
      )}
      <div className="plan-origin">0, 0 · Vue de dessus · mm</div>
      <button className="sr-only" onClick={() => onTool('select')}>
        Terminer le dessin
      </button>
    </div>
  );
}
