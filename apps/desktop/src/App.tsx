import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import {
  Armchair,
  ArrowRight,
  Box,
  ChevronRight,
  CircleHelp,
  FilePlus2,
  FolderOpen,
  Home,
  Layers3,
  MousePointer2,
  Redo2,
  Save,
  Settings2,
  Undo2,
  X,
} from 'lucide-react';
const Viewport = lazy(() =>
  import('./Viewport').then((module) => ({ default: module.Viewport })),
);
import { displayMm, emptySnapshot, type Panel, type Snapshot } from './types';
import { usePreferences } from './theme';
import { fr } from './i18n';
import {
  UpdatesPanel,
  LogsPage,
  reportDiagnostic,
  APP_VERSION,
} from './Support';
import { WorkshopForm, type WorkshopKind } from './WorkshopForm';
import type { Furniture } from './types';
import {
  DrawingToolbox,
  DrawingPlan,
  defaultDrawingOptions,
  type DrawingTool,
  type RectangleStroke,
} from './DrawingTools';
const desktop = isTauri();
const previewPanel: Panel = {
  id: 'preview',
  name: 'Panneau de démonstration',
  length_um: 720000,
  width_um: 560000,
  thickness_um: 18000,
};
type Page = 'home' | 'editor' | 'settings' | 'logs';

export function App() {
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot);
  const [page, setPage] = useState<Page>('editor');
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('Mon premier meuble');
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('select');
  const [drawingOptions, setDrawingOptions] = useState(defaultDrawingOptions);
  const [view, setView] = useState<'plan' | '3d'>('plan');
  const [workshop, setWorkshop] = useState<{
    kind: WorkshopKind;
    furniture?: Furniture;
  } | null>(null);
  const { theme, setTheme } = usePreferences();
  const [systemDark, setSystemDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const dark = theme === 'dark' || (theme === 'system' && systemDark);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const listener = () => setSystemDark(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    if (desktop)
      invoke<Snapshot>('current_project')
        .then(setSnapshot)
        .catch((e) => setError(String(e)));
  }, []);
  const run = useCallback(
    async (command: string, args?: Record<string, unknown>) => {
      setBusy(true);
      setError('');
      setNotice('');
      try {
        const result = await invoke<Snapshot | null>(command, args);
        if (result) {
          setSnapshot(result);
          if (['history', 'open_project', 'new_project'].includes(command)) {
            setWorkshop(null);
            setDrawingTool('select');
          }
          setSelected((previous) =>
            result.project?.panels.some((panel) => panel.id === previous)
              ? previous
              : (result.project?.panels[0]?.id ?? null),
          );
          reportDiagnostic(
            (
              {
                configure_room: 'workshop.room.ok',
                put_furniture: 'workshop.furniture.ok',
                add_panel: 'workshop.panel.ok',
                draw_rectangle: 'workshop.drawing.ok',
                new_project: 'project.new.ok',
                open_project: 'project.open.ok',
                save_project: 'project.save.ok',
                resize_panel: 'project.resize.ok',
                history: 'history.ok',
              } as Record<string, string>
            )[command] ?? 'ipc.failed',
          );
          if (command === 'save_project') setNotice('Projet enregistré.');
          return true;
        }
        return false;
      } catch (e) {
        reportDiagnostic(
          (
            {
              configure_room: 'workshop.room.failed',
              put_furniture: 'workshop.furniture.failed',
              add_panel: 'workshop.panel.failed',
              draw_rectangle: 'workshop.drawing.failed',
              new_project: 'project.new.failed',
              open_project: 'project.open.failed',
              save_project: 'project.save.failed',
              resize_panel: 'project.resize.failed',
              history: 'history.failed',
            } as Record<string, string>
          )[command] ?? 'ipc.failed',
        );
        setError(String(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );
  const canReplace = useCallback(async () => {
    if (!snapshot.dirty) return true;
    try {
      return await invoke<boolean>('confirm_discard');
    } catch (e) {
      setError(String(e));
      return false;
    }
  }, [snapshot.dirty]);
  const open = useCallback(async () => {
    if ((await canReplace()) && (await run('open_project'))) setPage('editor');
  }, [canReplace, run]);
  const save = useCallback(
    (saveAs = false) => {
      void run('save_project', { saveAs });
    },
    [run],
  );
  useEffect(() => {
    if (!desktop) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listen<string>('desktop-action', ({ payload }) => {
      if (busy) return;
      if (payload === 'project-new') setCreating(true);
      if (payload === 'project-open') void open();
      if (payload === 'project-save') save();
      if (payload === 'project-save-as') save(true);
      if (payload === 'page-editor') setPage('editor');
      if (payload === 'page-home') setPage('home');
      if (payload === 'page-logs') setPage('logs');
      if (payload === 'page-settings') setPage('settings');
    })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((e) => setError(String(e)));
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [busy, open, save]);
  useEffect(() => {
    if (!desktop) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void getCurrentWindow()
      .onCloseRequested(async (event) => {
        if (!busy && !snapshot.dirty) return;
        event.preventDefault();
        if (busy) return;
        try {
          if (await invoke<boolean>('confirm_discard'))
            await getCurrentWindow().destroy();
        } catch (e) {
          setError(String(e));
        }
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((e) => setError(String(e)));
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [snapshot.dirty, busy]);
  const activateDrawingTool = useCallback((tool: DrawingTool) => {
    setDrawingTool(tool);
    setView('plan');
    setWorkshop(null);
    setError('');
    setDrawingOptions((previous) => ({
      ...previous,
      height:
        tool === 'room' ? '2500' : tool === 'cabinet' ? '720' : previous.height,
    }));
  }, []);
  const selectDrawingObject = (id: string) => {
    setSelected(id);
    setError('');
    const furniture = snapshot.project?.furniture?.find(
      (item) => item.id === id,
    );
    setWorkshop(furniture ? { kind: 'furniture', furniture } : null);
  };
  const commitDrawing = async (drawing: RectangleStroke) => {
    const success = await run('draw_rectangle', { drawing });
    if (success) {
      setWorkshop(null);
      setNotice('Tracé validé.');
    }
    return success;
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (
        page !== 'editor' ||
        creating ||
        busy ||
        !snapshot.project ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      const shortcuts: Record<string, DrawingTool> = {
        v: 'select',
        r: 'room',
        p: 'panel',
        c: 'cabinet',
      };
      const tool = shortcuts[event.key.toLowerCase()];
      if (
        tool &&
        ((tool !== 'panel' && tool !== 'cabinet') || snapshot.project.room)
      ) {
        event.preventDefault();
        activateDrawingTool(tool);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [activateDrawingTool, page, busy, snapshot.project, creating]);
  const panel =
    snapshot.project?.panels.find((p) => p.id === selected) ??
    snapshot.project?.panels[0] ??
    previewPanel;
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await canReplace())) return;
    if (await run('new_project', { name, empty: true })) {
      setCreating(false);
      setPage('editor');
      setView('plan');
      setDrawingTool('room');
      setWorkshop(null);
    }
  };
  return (
    <div className={`app-shell ${page === 'editor' ? 'cad-layout' : ''}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage('home');
          }}
        >
          <span className="brand-mark">
            <Armchair size={23} />
          </span>
          <span>
            Atelier<span className="brand-light">Craft</span>
            <small>L’ATELIER NUMÉRIQUE</small>
          </span>
        </a>
        <div className="nav-caption">ESPACE DE TRAVAIL</div>
        <nav aria-label="Navigation principale">
          <button
            className={page === 'home' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('home')}
          >
            <Home size={18} />
            {fr.home}
          </button>
          <button
            className={page === 'editor' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('editor')}
          >
            <Box size={18} />
            {fr.editor}
            {snapshot.project && <span className="nav-dot" />}
          </button>
        </nav>
        <div className="roadmap-note">
          <Layers3 size={20} />
          <strong>Un atelier qui grandit</strong>
          <p>{fr.future}</p>
          <span>Socle V0.1 · En développement</span>
        </div>
        <div className="sidebar-bottom">
          <button
            className={page === 'logs' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('logs')}
          >
            <CircleHelp size={18} />
            Journaux
          </button>
          <button
            className={page === 'settings' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('settings')}
          >
            <Settings2 size={18} />
            {fr.settings}
          </button>
          <div className="version">
            AtelierCraft <span>{APP_VERSION}</span>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Mon atelier <ChevronRight size={14} />
            <strong>
              {page === 'home'
                ? fr.home
                : page === 'logs'
                  ? 'Journaux'
                  : page === 'settings'
                    ? fr.settings
                    : (snapshot.project?.name ?? fr.editor)}
            </strong>
          </div>
          <span className="local-badge">
            <span />
            Local · Sans compte
          </span>
        </header>
        {!desktop && (
          <div className="preview-banner">
            <CircleHelp size={16} />
            {fr.preview}
          </div>
        )}
        {error && (
          <div className="message error" role="alert">
            {error}
            <button onClick={() => setError('')} aria-label="Fermer l’erreur">
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <div className="message success" role="status">
            {notice}
          </div>
        )}
        {page === 'home' && (
          <div className="home-page">
            <div className="eyebrow">BIENVENUE DANS VOTRE ATELIER</div>
            <h1>{fr.welcome}</h1>
            <p className="intro">{fr.intro}</p>
            <div className="hero-card">
              <div className="hero-content">
                <span className="pill">DE L’IDÉE À LA MATIÈRE</span>
                <h2>
                  Le prochain meuble
                  <br />
                  commence ici.
                </h2>
                <p>
                  Créez un projet, ajustez vos dimensions
                  <br />
                  et explorez votre conception en 3D.
                </p>
                <button
                  className="button primary"
                  disabled={!desktop || busy}
                  onClick={() => setCreating(true)}
                >
                  <FilePlus2 size={18} />
                  {fr.newProject}
                  <ArrowRight size={17} />
                </button>
              </div>
              <div className="cabinet-art" aria-hidden="true">
                <div className="cabinet-top" />
                <div className="cabinet-side" />
                <div className="cabinet-front">
                  <div />
                  <div />
                </div>
                <span className="dimension-line">600 mm</span>
              </div>
            </div>
            <div className="section-title">
              <h2>Votre espace de création</h2>
              <span>À votre rythme, en local.</span>
            </div>
            <div className="action-grid">
              <button
                className="action-card"
                disabled={!desktop || busy}
                onClick={() => setCreating(true)}
              >
                <span className="action-icon">
                  <FilePlus2 size={24} />
                </span>
                <strong>Partir d’une idée</strong>
                <p>Un projet vierge et un premier panneau à dimensionner.</p>
                <span className="text-link">
                  Créer un projet <ArrowRight size={16} />
                </span>
              </button>
              <button
                className="action-card"
                disabled={!desktop || busy}
                onClick={() => void open()}
              >
                <span className="action-icon">
                  <FolderOpen size={24} />
                </span>
                <strong>Retrouver un projet</strong>
                <p>
                  Ouvrez un fichier .ateliercraft enregistré sur votre
                  ordinateur.
                </p>
                <span className="text-link">
                  Parcourir les fichiers <ArrowRight size={16} />
                </span>
              </button>
              {snapshot.project ? (
                <button
                  className="action-card"
                  onClick={() => setPage('editor')}
                >
                  <span className="action-icon">
                    <Box size={24} />
                  </span>
                  <strong>{snapshot.project.name}</strong>
                  <p>{snapshot.dirty ? fr.unsaved : fr.saved}</p>
                  <span className="text-link">
                    Reprendre le projet <ArrowRight size={16} />
                  </span>
                </button>
              ) : (
                <div className="action-card quiet">
                  <span className="action-icon">
                    <Armchair size={24} />
                  </span>
                  <strong>Pensé pour fabriquer</strong>
                  <p>
                    Des mesures précises, une conception locale et un logiciel
                    libre.
                  </p>
                  <span className="card-footnote">{fr.tagline}</span>
                </div>
              )}
            </div>
            <div className="home-footer">
              <span className="status-dot" />
              Vos fichiers restent sur votre ordinateur.
            </div>
          </div>
        )}
        {page === 'editor' && (
          <>
            <div className="editor-toolbar">
              <div>
                <strong>
                  {snapshot.project?.name ?? 'Explorer l’éditeur'}
                </strong>
                <span className="small muted">
                  {snapshot.project
                    ? snapshot.dirty
                      ? ' · Non enregistré'
                      : ' · Enregistré'
                    : ' · Aperçu 3D'}
                </span>
              </div>
              <div className="toolbar-actions">
                <button
                  className="button secondary"
                  disabled={!desktop || busy}
                  onClick={() => setCreating(true)}
                >
                  <FilePlus2 size={16} />
                  Nouveau
                </button>
                <button
                  className="icon-button"
                  title="Annuler"
                  aria-label="Annuler"
                  disabled={busy || !snapshot.can_undo}
                  onClick={() => void run('history', { redo: false })}
                >
                  <Undo2 size={18} />
                </button>
                <button
                  className="icon-button"
                  title="Rétablir"
                  aria-label="Rétablir"
                  disabled={busy || !snapshot.can_redo}
                  onClick={() => void run('history', { redo: true })}
                >
                  <Redo2 size={18} />
                </button>
                <button
                  className="button secondary"
                  disabled={!desktop || busy}
                  onClick={() => void open()}
                >
                  <FolderOpen size={16} />
                  Ouvrir
                </button>
                <button
                  className="button secondary"
                  disabled={!desktop || busy || !snapshot.project}
                  onClick={() => save(true)}
                >
                  Enregistrer sous…
                </button>
                <button
                  className="button primary"
                  disabled={!desktop || busy || !snapshot.project}
                  onClick={() => save()}
                >
                  <Save size={16} />
                  {fr.save}
                </button>
              </div>
            </div>
            <div className="drawing-viewbar">
              <div role="group" aria-label="Vue de travail">
                <button
                  className={view === 'plan' ? 'active' : ''}
                  onClick={() => setView('plan')}
                >
                  Plan de dessin
                </button>
                <button
                  className={view === '3d' ? 'active' : ''}
                  onClick={() => {
                    setDrawingTool('select');
                    setView('3d');
                  }}
                >
                  Vue 3D
                </button>
              </div>
              <span>
                {snapshot.project?.room
                  ? `Pièce : ${displayMm(snapshot.project.room.length_um)} × ${displayMm(snapshot.project.room.width_um)} mm`
                  : 'Dessinez une pièce pour commencer.'}
              </span>
            </div>
            <div className="editor-body">
              <DrawingToolbox
                tool={drawingTool}
                onTool={activateDrawingTool}
                options={drawingOptions}
                onOptions={setDrawingOptions}
                disabled={!desktop || busy || !snapshot.project}
                hasRoom={!!snapshot.project?.room}
              />

              <aside
                className={`tree panel ${view === 'plan' ? 'plan-tree' : ''}`}
              >
                <h2>{fr.projectTree}</h2>
                <div className="tree-root">
                  <ChevronRight size={14} />
                  <Layers3 size={16} />
                  {snapshot.project?.name ?? 'Scène de démonstration'}
                </div>
                {snapshot.project?.furniture?.map((furniture) => (
                  <button
                    key={furniture.id}
                    className="tree-item furniture-item"
                    onClick={() => {
                      setError('');
                      setWorkshop({ kind: 'furniture', furniture });
                    }}
                  >
                    <Armchair size={16} />
                    {furniture.name} · Configurer
                  </button>
                ))}
                {(snapshot.project?.panels ?? [previewPanel]).map((p) => (
                  <button
                    key={p.id}
                    className={
                      selected === p.id ? 'tree-item selected' : 'tree-item'
                    }
                    onClick={() => setSelected(p.id)}
                  >
                    <Box size={16} />
                    {p.name}
                  </button>
                ))}
                <p className="panel-hint">
                  Sélectionnez un panneau pour consulter ses dimensions.
                </p>
              </aside>
              <section className="scene">
                {view === 'plan' && snapshot.project ? (
                  <DrawingPlan
                    key={`${snapshot.project.id}-${drawingTool}`}
                    project={snapshot.project}
                    tool={drawingTool}
                    options={drawingOptions}
                    disabled={busy}
                    selected={selected}
                    onSelect={selectDrawingObject}
                    onDraw={commitDrawing}
                    onTool={activateDrawingTool}
                    onConfigureRoom={() => {
                      setError('');
                      setWorkshop({ kind: 'room' });
                    }}
                  />
                ) : (
                  <>
                    <div className="scene-caption">
                      <span>
                        <MousePointer2 size={14} />
                        Sélection
                      </span>
                      <span>Perspective · mm</span>
                    </div>
                    <Suspense
                      fallback={
                        <div className="viewport-error" role="status">
                          Chargement de la vue 3D…
                        </div>
                      }
                    >
                      <Viewport
                        panels={snapshot.project?.panels ?? [previewPanel]}
                        room={snapshot.project?.room ?? null}
                        selected={selected}
                        onSelect={(id) => {
                          setSelected(id);
                          setWorkshop(null);
                        }}
                        dark={dark}
                      />
                    </Suspense>
                    <div className="scene-help">
                      Glisser : orbite · Molette : zoom · Clic droit :
                      déplacement
                    </div>
                  </>
                )}
              </section>
              <aside className="inspector panel">
                <h2>{workshop ? 'Propriétés de l’objet' : fr.inspector}</h2>
                {workshop ? (
                  <WorkshopForm
                    key={`${workshop.kind}-${workshop.furniture?.id ?? 'room'}`}
                    kind={workshop.kind}
                    furniture={workshop.furniture}
                    room={snapshot.project?.room}
                    busy={busy}
                    error={error}
                    onClose={() => setWorkshop(null)}
                    onApply={run}
                  />
                ) : (
                  <>
                    {panel.furniture_id && (
                      <button
                        className="button secondary"
                        onClick={() => {
                          const furniture = snapshot.project?.furniture?.find(
                            (f) => f.id === panel.furniture_id,
                          );
                          if (furniture) {
                            setError('');
                            setWorkshop({ kind: 'furniture', furniture });
                          }
                        }}
                      >
                        Configurer ce meuble
                      </button>
                    )}
                    {selected === panel.id ? (
                      <Inspector
                        key={`${panel.id}-${panel.length_um}-${panel.width_um}-${panel.thickness_um}`}
                        panel={panel}
                        disabled={
                          !desktop ||
                          busy ||
                          !snapshot.project ||
                          !!panel.furniture_id
                        }
                        onApply={(length, width, thickness) =>
                          void run('resize_panel', {
                            id: panel.id,
                            length,
                            width,
                            thickness,
                          })
                        }
                      />
                    ) : (
                      <p className="panel-hint">{fr.noSelection}</p>
                    )}
                  </>
                )}
              </aside>
            </div>
            <footer className="statusbar">
              <span>
                <span className="status-dot" />
                {busy ? 'Opération en cours…' : 'Prêt'}
              </span>
              <span className="file-path" title={snapshot.path ?? ''}>
                {snapshot.path ??
                  (snapshot.project
                    ? 'Projet non enregistré'
                    : 'Scène de démonstration')}
              </span>
              <span>Unités : mm · Précision : 0,001 mm</span>
            </footer>
          </>
        )}
        {page === 'logs' && <LogsPage />}
        {page === 'settings' && (
          <div className="settings-page">
            <div className="eyebrow">VOTRE ESPACE, VOS PRÉFÉRENCES</div>
            <h1>{fr.settings}</h1>
            <UpdatesPanel onBusy={setBusy} />
            <section className="settings-card">
              <h2>{fr.themes}</h2>
              <p>Choisissez l’ambiance de votre atelier.</p>
              <div className="theme-options">
                {(['light', 'dark', 'system'] as const).map((value) => (
                  <button
                    key={value}
                    className={
                      theme === value ? 'theme-option chosen' : 'theme-option'
                    }
                    aria-pressed={theme === value}
                    onClick={() => setTheme(value)}
                  >
                    <span className={`theme-preview ${value}`} />
                    {fr[value]}
                  </button>
                ))}
              </div>
            </section>
            <section className="settings-card">
              <h2>À propos d’AtelierCraft</h2>
              <p>Version {APP_VERSION} · Alpha en développement</p>
              <p>Interface française · Données locales · Aucun compte requis</p>
              <p>
                Aménagement, fabrication, stocks et extensions : prévus aux
                prochaines étapes.
              </p>
            </section>
          </div>
        )}
      </main>
      {creating && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-title"
          >
            <button
              className="modal-close icon-button"
              aria-label="Fermer"
              onClick={() => setCreating(false)}
              disabled={busy}
            >
              <X size={20} />
            </button>
            <span className="action-icon">
              <FilePlus2 size={26} />
            </span>
            <h2 id="new-title">Un nouveau départ.</h2>
            <p>
              Donnez un nom au projet. Dessinez ensuite la pièce et les meubles
              directement dans le plan avec les boîtes à outils.
            </p>
            <form onSubmit={(event) => void create(event)}>
              <label htmlFor="project-name">Nom du projet</label>
              <input
                id="project-name"
                autoFocus
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={busy}
              />
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setCreating(false)}
                  disabled={busy}
                >
                  Annuler
                </button>
                <button className="button primary" disabled={busy}>
                  {busy ? 'Création…' : 'Créer le projet'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
function Inspector({
  panel,
  disabled,
  onApply,
}: {
  panel: Panel;
  disabled: boolean;
  onApply: (length: string, width: string, thickness: string) => void;
}) {
  const [length, setLength] = useState(displayMm(panel.length_um));
  const [width, setWidth] = useState(displayMm(panel.width_um));
  const [thickness, setThickness] = useState(displayMm(panel.thickness_um));
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(length, width, thickness);
      }}
    >
      <div className="object-heading">
        <span className="action-icon">
          <Box size={22} />
        </span>
        <strong>{panel.name}</strong>
        <span className="object-type">PANNEAU RECTANGULAIRE</span>
      </div>
      <h3>Dimensions de fabrication</h3>
      {[
        { label: fr.length, value: length, set: setLength },
        { label: fr.width, value: width, set: setWidth },
        { label: fr.thickness, value: thickness, set: setThickness },
      ].map((field) => (
        <label className="dimension-field" key={field.label}>
          <span>{field.label}</span>
          <div>
            <input
              inputMode="decimal"
              required
              value={field.value}
              onChange={(event) => field.set(event.target.value)}
              disabled={disabled}
            />
            <span>mm</span>
          </div>
        </label>
      ))}
      <button className="button primary full" disabled={disabled}>
        {fr.apply}
      </button>
      <p className="panel-hint">
        Les mesures sont validées par Rust, avec une précision de 0,001 mm.
      </p>
    </form>
  );
}
