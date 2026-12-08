import desktopPackage from '../package.json';
export const APP_VERSION = desktopPackage.version;
import { useEffect, useState } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
export function reportDiagnostic(code: string) {
  if (isTauri())
    void invoke('record_diagnostic', { code }).catch((error) =>
      console.error('Journal indisponible', error),
    );
}
interface UpdateStatus {
  current: string;
  version: string | null;
  notes: string;
  size: number;
  message: string;
}
export function UpdatesPanel({
  onBusy,
}: { onBusy?: (busy: boolean) => void } = {}) {
  const [status, setStatus] = useState<UpdateStatus | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!isTauri()) return;
    let stopped = false;
    let stop: (() => void) | undefined;
    void listen<number>('update-progress', (event) =>
      setProgress(event.payload),
    )
      .then((fn) => {
        if (stopped) fn();
        else stop = fn;
      })
      .catch((e) => setMessage(String(e)));
    return () => {
      stopped = true;
      stop?.();
    };
  }, []);
  const check = async () => {
    onBusy?.(true);
    setBusy(true);
    setStatus(null);
    setMessage('');
    try {
      setStatus(await invoke<UpdateStatus>('check_updates'));
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };
  const download = async () => {
    onBusy?.(true);
    setBusy(true);
    setMessage('');
    setProgress(0);
    try {
      const done = await invoke<boolean>('download_update');
      setMessage(
        done
          ? 'Téléchargement vérifié et enregistré. Vous pouvez lancer l’installateur lorsque vos projets sont sauvegardés.'
          : 'Téléchargement annulé.',
      );
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };
  return (
    <section className="settings-card">
      <h2>Mises à jour de l’alpha</h2>
      <p>
        Vérification manuelle sur les versions publiées du dépôt GitHub
        AtelierCraft. Aucun téléchargement automatique.
      </p>
      <button
        className="button primary"
        disabled={!isTauri() || busy}
        onClick={() => void check()}
      >
        {busy ? 'Opération en cours…' : 'Rechercher une mise à jour'}
      </button>
      {status && (
        <div role="status">
          <p>Version installée : {status.current}</p>
          <p>{status.message}</p>
          {status.version && (
            <>
              <h3>
                Version {status.version} ·{' '}
                {(status.size / 1_000_000).toFixed(1)} Mo
              </h3>
              <pre className="release-notes">
                {status.notes || 'Aucune note de version.'}
              </pre>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => void download()}
              >
                Télécharger…
              </button>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setStatus(null)}
              >
                Plus tard
              </button>
            </>
          )}
        </div>
      )}
      {busy && status?.version && (
        <button
          className="button secondary"
          onClick={() => {
            void invoke('cancel_update')
              .then(() => setMessage('Annulation demandée…'))
              .catch((e) => setMessage(String(e)));
          }}
        >
          Annuler le téléchargement
        </button>
      )}
      {busy && progress > 0 && (
        <p role="status">Téléchargement : {progress} %</p>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
interface LogView {
  text: string;
  version: string;
  platform: string;
}
export function LogsPage() {
  const [logs, setLogs] = useState<LogView | null>(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState('all');
  const refresh = async () => {
    setBusy(true);
    setMessage('');
    try {
      setLogs(await invoke<LogView>('read_logs'));
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (isTauri())
      void invoke<LogView>('read_logs')
        .then(setLogs)
        .catch((e) => setMessage(String(e)));
  }, []);
  const exportLogs = async () => {
    setBusy(true);
    try {
      setMessage(
        (await invoke<boolean>('export_logs'))
          ? 'Diagnostic exporté.'
          : 'Export annulé.',
      );
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="settings-page">
      <h1>Journaux de diagnostic</h1>
      <p className="intro">
        Les derniers événements permettent de retrouver l’action qui a échoué.
        Les journaux sont conservés localement ; aucun envoi automatique.
      </p>
      <section className="settings-card">
        <p>
          Version {logs?.version ?? '—'} · {logs?.platform ?? '—'}
        </p>
        <div className="toolbar-actions">
          <button
            className="button primary"
            disabled={!isTauri() || busy}
            onClick={() => void refresh()}
          >
            Actualiser les journaux
          </button>
          <button
            className="button secondary"
            disabled={!isTauri() || busy || !logs}
            onClick={() => void exportLogs()}
          >
            Exporter le diagnostic…
          </button>
          <label>
            Afficher{' '}
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">Tous les événements</option>
              <option value="ERROR">Erreurs</option>
            </select>
          </label>
        </div>
        <p>
          Codes : project.new/open/save/resize = projet ; frontend = interface ;
          viewport = vue 3D ; update = mise à jour. Horodatages Unix,
          informations système et version inclus. Les noms et contenus de
          projets ne sont pas collectés.
        </p>
        <pre className="log-view" tabIndex={0}>
          {logs?.text
            .split('\n')
            .filter(
              (line) => filter === 'all' || line.includes('"level":"ERROR"'),
            )
            .join('\n') || 'Aucun événement à afficher.'}
        </pre>
        {message && <p role="status">{message}</p>}
      </section>
    </div>
  );
}
