import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toast } from "../components/Toast/Toast";
import { api, ApiError } from "../utils/api";

/** De onde vem a vaga: catálogo da FACAPE (id da oportunidade) ou lista de estágios (id em data/jobs.ts). */
export type JobSource = "facape" | "mercado";

/** O que fica guardado da vaga, para a lista de salvas funcionar mesmo depois que ela sair do ar. */
export type SavedJobData = {
  title: string;
  company?: string | null;
  location?: string | null;
  url?: string | null;
  description?: string | null;
};

export type SavedJob = SavedJobData & { source: JobSource; job_id: string; saved_at: string };

type Status = "off" | "loading" | "ready" | "error";

type SavedJobsValue = {
  /** "off" para visitantes: os botões de salvar nem aparecem. */
  status: Status;
  items: SavedJob[];
  isSaved: (source: JobSource, id: string) => boolean;
  /** Salva ou tira das salvas. A tela muda na hora; se a API recusar, volta como estava e mostra o motivo. */
  toggle: (source: JobSource, id: string, data: SavedJobData) => void;
  retry: () => void;
};

const SavedJobsContext = createContext<SavedJobsValue | null>(null);

const keyOf = (source: JobSource, id: string) => `${source}:${id}`;
const newestFirst = (a: SavedJob, b: SavedJob) => b.saved_at.localeCompare(a.saved_at);
/** Limites do backend (schemas/saved_jobs.py): textos maiores seriam recusados. */
const clip = (text: string | null | undefined, max: number) => (text ? text.slice(0, max) : null);

function payload(data: SavedJobData): SavedJobData {
  return {
    title: data.title.slice(0, 300),
    company: clip(data.company, 200),
    location: clip(data.location, 200),
    url: data.url && /^https?:\/\//i.test(data.url) && data.url.length <= 2000 ? data.url : null,
    description: clip(data.description, 2000),
  };
}

/** Vagas salvas na conta (GET/PUT/DELETE /saved-jobs). Remonte com `key` ao trocar de usuário. */
export function SavedJobsProvider({ authenticated, children }: { authenticated: boolean; children: ReactNode }) {
  const [status, setStatus] = useState<Status>(authenticated ? "loading" : "off");
  const [items, setItems] = useState<SavedJob[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    setStatus("loading");
    api<SavedJob[]>("/saved-jobs", { auth: true })
      .then((list) => {
        if (!active) return;
        setItems(list);
        setStatus("ready");
      })
      .catch(() => active && setStatus("error"));
    return () => {
      active = false;
    };
  }, [authenticated, attempt]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const saved = useMemo(() => new Set(items.map((j) => keyOf(j.source, j.job_id))), [items]);
  const isSaved = useCallback((source: JobSource, id: string) => saved.has(keyOf(source, id)), [saved]);

  const toggle = useCallback(
    (source: JobSource, id: string, data: SavedJobData) => {
      const key = keyOf(source, id);
      if (status !== "ready" || busy.current.has(key)) return;
      busy.current.add(key);
      const path = `/saved-jobs/${source}/${encodeURIComponent(id)}`;
      const isThis = (j: SavedJob) => keyOf(j.source, j.job_id) === key;
      const without = (list: SavedJob[]) => list.filter((j) => !isThis(j));
      // Desfaz só esta vaga: um clique em outra, no meio do caminho, continua valendo.
      const fail = (undo: (list: SavedJob[]) => SavedJob[], e: unknown, fallback: string) => {
        setItems(undo);
        setNotice(e instanceof ApiError ? e.message : fallback);
      };
      const done = () => busy.current.delete(key);

      const current = items.find(isThis);
      if (current) {
        setItems(without);
        api(path, { method: "DELETE", auth: true })
          .catch((e) => fail((list) => [...without(list), current].sort(newestFirst), e, "Não foi possível tirar a vaga das salvas."))
          .finally(done);
      } else {
        const body = payload(data);
        setItems((list) => [{ ...body, source, job_id: id, saved_at: new Date().toISOString() }, ...without(list)]);
        api<SavedJob>(path, { method: "PUT", auth: true, body })
          .then((row) => setItems((list) => list.map((j) => (isThis(j) ? row : j))))
          .catch((e) => fail(without, e, "Não foi possível salvar a vaga."))
          .finally(done);
      }
    },
    [status, items],
  );

  const value = useMemo<SavedJobsValue>(
    () => ({ status, items, isSaved, toggle, retry: () => setAttempt((n) => n + 1) }),
    [status, items, isSaved, toggle],
  );

  return (
    <SavedJobsContext.Provider value={value}>
      {children}
      <Toast message={notice} onClose={() => setNotice(null)} />
    </SavedJobsContext.Provider>
  );
}

export function useSavedJobs() {
  const ctx = useContext(SavedJobsContext);
  if (!ctx) throw new Error("useSavedJobs deve ser usado dentro de <SavedJobsProvider>");
  return ctx;
}
