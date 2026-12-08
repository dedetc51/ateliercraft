import { useState, type FormEvent } from 'react';
import { displayMm, type Furniture, type Room } from './types';
export type WorkshopKind = 'room' | 'panel' | 'furniture';
export function RoomFields({
  values,
  onChange,
}: {
  values: { length: string; width: string; height: string };
  onChange: (values: { length: string; width: string; height: string }) => void;
}) {
  return (
    <fieldset className="workshop-fields">
      <legend>Pièce rectangulaire · dimensions intérieures en mm</legend>
      {(
        [
          { key: 'length', label: 'Longueur de la pièce' },
          { key: 'width', label: 'Largeur de la pièce' },
          { key: 'height', label: 'Hauteur sous plafond' },
        ] as const
      ).map((field) => (
        <label key={field.key}>
          {field.label}
          <input
            required
            inputMode="decimal"
            value={values[field.key]}
            onChange={(event) =>
              onChange({ ...values, [field.key]: event.target.value })
            }
          />
        </label>
      ))}
    </fieldset>
  );
}
export function WorkshopForm({
  kind,
  room,
  furniture,
  busy,
  error,
  onClose,
  onApply,
}: {
  kind: WorkshopKind;
  room?: Room | null;
  furniture?: Furniture;
  busy: boolean;
  error: string;
  onClose: () => void;
  onApply: (command: string, args: Record<string, unknown>) => Promise<boolean>;
}) {
  const [dimensions, setDimensions] = useState({
    length: displayMm(room?.length_um ?? 4000000),
    width: displayMm(room?.width_um ?? 3000000),
    height: displayMm(room?.height_um ?? 2500000),
  });
  const [fields, setFields] = useState({
    name: furniture?.name ?? 'Caisson',
    width: displayMm(furniture?.width_um ?? 600000),
    height: displayMm(furniture?.height_um ?? 720000),
    depth: displayMm(furniture?.depth_um ?? 560000),
    thickness: displayMm(furniture?.thickness_um ?? 18000),
    shelves: String(furniture?.shelves ?? 2),
    length: '720',
  });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const command =
      kind === 'room'
        ? 'configure_room'
        : kind === 'panel'
          ? 'add_panel'
          : 'put_furniture';
    const args =
      kind === 'room'
        ? { room: dimensions }
        : kind === 'panel'
          ? {
              input: {
                length: fields.length,
                width: fields.depth,
                thickness: fields.thickness,
              },
            }
          : {
              input: {
                id: furniture?.id ?? null,
                name: fields.name,
                width: fields.width,
                height: fields.height,
                depth: fields.depth,
                thickness: fields.thickness,
                shelves: Number(fields.shelves),
              },
            };
    if (await onApply(command, args)) onClose();
  };
  const input = (key: keyof typeof fields, label: string) => (
    <label key={key}>
      {label}
      <input
        required
        inputMode={key === 'name' ? 'text' : 'decimal'}
        maxLength={key === 'name' ? 80 : 20}
        value={fields[key]}
        onChange={(event) =>
          setFields({ ...fields, [key]: event.target.value })
        }
      />
    </label>
  );
  return (
    <div className="modal-backdrop">
      <section
        className="modal workshop-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workshop-title"
      >
        <h2 id="workshop-title">
          {kind === 'room'
            ? 'Configurer la pièce'
            : kind === 'panel'
              ? 'Ajouter un panneau libre'
              : furniture
                ? 'Configurer le meuble'
                : 'Ajouter un caisson'}
        </h2>
        <form onSubmit={(event) => void submit(event)}>
          <fieldset disabled={busy} className="workshop-fields">
            {kind === 'room' ? (
              <RoomFields values={dimensions} onChange={setDimensions} />
            ) : kind === 'panel' ? (
              <>
                {input('length', 'Longueur du panneau (mm)')}
                {input('depth', 'Largeur du panneau (mm)')}
                {input('thickness', 'Épaisseur (mm)')}
              </>
            ) : (
              <>
                {input('name', 'Nom du meuble')}
                {input('width', 'Largeur extérieure (mm)')}
                {input('height', 'Hauteur extérieure (mm)')}
                {input('depth', 'Profondeur (mm)')}
                {input('thickness', 'Épaisseur des panneaux (mm)')}
                {input('shelves', 'Nombre d’étagères')}
                <p>
                  Joues pleines, dessus et dessous entre les joues, sans fond ni
                  portes. Le placement dans la pièce est automatique. Les
                  panneaux sont recalculés par Rust.
                </p>
              </>
            )}
          </fieldset>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={onClose}
            >
              Annuler
            </button>
            <button className="button primary" disabled={busy}>
              Valider
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
