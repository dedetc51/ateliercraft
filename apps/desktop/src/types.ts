export interface Panel {
  position_um?: [number, number, number];
  orientation?: 'horizontal' | 'vertical';
  furniture_id?: string | null;
  id: string;
  name: string;
  length_um: number;
  width_um: number;
  thickness_um: number;
}
export interface Project {
  id: string;
  name: string;
  created_at: number;
  modified_at: number;
  panels: Panel[];
  room?: Room | null;
  furniture?: Furniture[];
}
export interface Snapshot {
  project: Project | null;
  path: string | null;
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
}
export const emptySnapshot: Snapshot = {
  project: null,
  path: null,
  dirty: false,
  can_undo: false,
  can_redo: false,
};
// Display conversion only. Parsing and manufacturing validation belong to Rust.
export function displayMm(um: number): string {
  return (um / 1000).toLocaleString('fr-FR', {
    maximumFractionDigits: 3,
    useGrouping: false,
  });
}
export interface Room {
  length_um: number;
  width_um: number;
  height_um: number;
}
export interface Furniture {
  id: string;
  name: string;
  width_um: number;
  height_um: number;
  depth_um: number;
  thickness_um: number;
  shelves: number;
  position_um: [number, number, number];
}
