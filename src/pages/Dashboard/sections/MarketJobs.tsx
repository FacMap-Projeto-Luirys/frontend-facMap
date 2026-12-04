import { useEffect, useId, useMemo, useState } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { Modal } from "../../../components/Modal/Modal";
import { useSavedJobs, type SavedJobData } from "../../../context/SavedJobsContext";
import { AREAS, COLORS, JOB_SKILLS, type AreaId } from "../../../data/content";
import { accent, cx } from "../../../utils/accent";
import { api, ApiError } from "../../../utils/api";
import { hasKeyword, normalize } from "../../../utils/text";
import { analyzeJob } from "./analyzeHandoff";
import { Disclaimer, SaveJobButton } from "./shared";
import s from "../Dashboard.module.css";

/** Estágio em tecnologia de outro site, como o backend devolve (GET /jobs/internships, dados da Adzuna). */
type ExternalJob = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  /** Nome do estado ("Pernambuco"); null quando a vaga não diz. */
  state: string | null;
  description: string;
  url: string;
  created: string | null;
  remote: boolean;
  regional: boolean;
};
type JobsResponse = { configured: boolean; fetched_at: string | null; jobs: ExternalJob[] };
type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: JobsResponse };

type Job = ExternalJob & {
  skills: (typeof JOB_SKILLS)[number][];
  areas: AreaId[];
  match: boolean;
  days: number | null;
};

type Filters = {
  q: string;
  area: AreaId | "";
  /** "" (todos), "regiao", "remoto" ou o nome de um estado. */
  place: string;
  days: number;
  mine: boolean;
};
const NO_FILTERS: Filters = { q: "", area: "", place: "", days: 0, mine: false };

const PAGE = 9;
/** Os termos de uso da Adzuna pedem a palavra "Adzuna" em cada vaga, com link para o site local. */
const ADZUNA_URL = "https://www.adzuna.com.br";

/** Habilidades do "Analisar vaga" encontradas no título e na descrição: dão as áreas da vaga. */
function skillsOf(job: ExternalJob) {
  const text = normalize(`${job.title} ${job.description}`);
  return JOB_SKILLS.filter((sk) => sk.keywords.some((kw) => hasKeyword(text, normalize(kw))));
}

/** O que guardar da vaga nas salvas: o suficiente para mostrar e abrir, mesmo depois que ela sair da Adzuna. */
const savedData = (job: ExternalJob): SavedJobData => ({
  title: job.title,
  company: job.company,
  location: job.location,
  url: job.url,
  description: job.description,
});

function daysSince(iso: string | null) {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return Number.isNaN(days) ? null : Math.max(days, 0);
}

/** "Publicada hoje", "Publicada há 5 dias" ou a data, para vagas com mais de um mês. */
function published(job: Job) {
  if (job.days === null || !job.created) return null;
  if (job.days === 0) return "Publicada hoje";
  if (job.days === 1) return "Publicada ontem";
  if (job.days <= 30) return `Publicada há ${job.days} dias`;
  return `Publicada em ${new Date(job.created).toLocaleDateString("pt-BR")}`;
}

function enrich(job: ExternalJob, recommended: AreaId[]): Job {
  const skills = skillsOf(job);
  const areas = [...new Set(skills.map((sk) => sk.area))];
  return { ...job, skills, areas, match: areas.some((a) => recommended.includes(a)), days: daysSince(job.created) };
}

function matches(job: Job, f: Filters) {
  if (f.mine && !job.match) return false;
  if (f.area && !job.areas.includes(f.area)) return false;
  if (f.place === "regiao" && !job.regional) return false;
  if (f.place === "remoto" && !job.remote) return false;
  if (f.place && f.place !== "regiao" && f.place !== "remoto" && job.state !== f.place) return false;
  if (f.days && (job.days === null || job.days > f.days)) return false;
  if (f.q.trim()) {
    const text = normalize(`${job.title} ${job.company ?? ""} ${job.location ?? ""} ${job.description}`);
    if (!normalize(f.q).trim().split(/\s+/).every((word) => text.includes(word))) return false;
  }
  return true;
}

export function AdzunaMark() {
  return (
    <span className={s.jobSource}>
      via
      <a className={s.adzuna} href={ADZUNA_URL} target="_blank" rel="noopener noreferrer">
        Adzuna
      </a>
    </span>
  );
}

function JobBadges({ job }: { job: Job }) {
  if (!job.regional && !job.remote && !job.match) return null;
  return (
    <div className={s.jobBadges}>
      {job.regional && <Badge color="green">Na região</Badge>}
      {job.remote && <Badge color="cyan">Remoto</Badge>}
      {job.match && (
        <span className={s.matchTag}>
          <Icon name="star" size={12} />
          Combina com seu perfil
        </span>
      )}
    </div>
  );
}

/** Quantas vagas há em cada opção de "Local": a região e as remotas podem estar zeradas. */
type Places = { regiao: number; remoto: number; states: [string, number][] };

function FilterBar({ filters, setFilters, places, recommendedTitles }: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  places: Places;
  recommendedTitles: string;
}) {
  const id = useId();
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters({ ...filters, [key]: value });
  return (
    <div className={s.jobFilters} role="search" aria-label="Filtrar estágios do mercado">
      <div className={cx(s.jobField, s.jobSearch)}>
        <label htmlFor={`${id}-q`} className={s.jobFieldLabel}>
          Buscar
        </label>
        <span className={s.jobInput}>
          <Icon name="search" size={16} />
          <input
            id={`${id}-q`}
            type="search"
            placeholder="Cargo, empresa, cidade ou tecnologia"
            value={filters.q}
            onChange={(e) => set("q", e.target.value)}
          />
        </span>
      </div>
      <div className={s.jobField}>
        <label htmlFor={`${id}-area`} className={s.jobFieldLabel}>
          Área
        </label>
        <select id={`${id}-area`} className={s.jobSelect} value={filters.area} onChange={(e) => set("area", e.target.value as Filters["area"])}>
          <option value="">Todas as áreas</option>
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
      </div>
      <div className={s.jobField}>
        <label htmlFor={`${id}-place`} className={s.jobFieldLabel}>
          Local
        </label>
        <select id={`${id}-place`} className={s.jobSelect} value={filters.place} onChange={(e) => set("place", e.target.value)}>
          <option value="">Todos os locais</option>
          <option value="regiao" disabled={!places.regiao}>
            Petrolina e Juazeiro ({places.regiao})
          </option>
          <option value="remoto" disabled={!places.remoto}>
            Remotas ({places.remoto})
          </option>
          {places.states.length > 0 && (
            <optgroup label="Estado">
              {places.states.map(([st, n]) => (
                <option key={st} value={st}>
                  {st} ({n})
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div className={s.jobField}>
        <label htmlFor={`${id}-days`} className={s.jobFieldLabel}>
          Publicada
        </label>
        <select id={`${id}-days`} className={s.jobSelect} value={filters.days} onChange={(e) => set("days", Number(e.target.value))}>
          <option value={0}>Qualquer data</option>
          <option value={7}>Últimos 7 dias</option>
          <option value={15}>Últimos 15 dias</option>
          <option value={30}>Últimos 30 dias</option>
        </select>
      </div>
      {recommendedTitles && (
        <label className={s.jobMine} title={`Vagas que pedem habilidades de ${recommendedTitles}`}>
          <input type="checkbox" checked={filters.mine} onChange={(e) => set("mine", e.target.checked)} />
          <span>Só as que combinam com meu perfil</span>
        </label>
      )}
    </div>
  );
}

function JobCard({ job, onDetails }: { job: Job; onDetails: () => void }) {
  const mainArea = AREAS.find((a) => a.id === job.areas[0]);
  return (
    <article className={cx(s.oppCard, s.jobCard)} style={accent(mainArea?.color ?? COLORS.brand)}>
      <div className={s.jobHead}>
        <div className={s.jobHeadText}>
          {job.company && <p className={s.jobCompany}>{job.company}</p>}
          <h3 className={s.jobTitle}>{job.title}</h3>
        </div>
        <SaveJobButton source="adzuna" id={job.id} data={savedData(job)} />
      </div>
      <p className={s.jobPlace}>
        <Icon name="map" size={13} />
        {job.location ?? "Local não informado"}
      </p>
      <JobBadges job={job} />
      <p className={s.jobDesc}>{job.description || "A empresa não enviou descrição. Veja os detalhes no site da vaga."}</p>
      {job.skills.length > 0 && (
        <div className={s.tags}>
          {job.skills.slice(0, 4).map((sk) => (
            <span key={sk.label} className={s.tag}>
              {sk.label}
            </span>
          ))}
        </div>
      )}
      <div className={s.jobFoot}>
        <span>{published(job)}</span>
        <AdzunaMark />
      </div>
      <div className={s.jobActions}>
        <Button variant="outline" size="sm" onClick={onDetails}>
          Ver detalhes
        </Button>
        <Button href={job.url} size="sm">
          Candidatar-se
          <Icon name="external" size={14} />
        </Button>
      </div>
    </article>
  );
}

function JobDetails({ job, recommended, onClose }: { job: Job | null; recommended: AreaId[]; onClose: () => void }) {
  const areas = job ? AREAS.filter((a) => job.areas.includes(a.id)) : [];
  const matched = areas.filter((a) => recommended.includes(a.id));
  // Analisar compara com as áreas da avaliação: só para quem já fez (visitantes chegam com `recommended` vazio).
  const canAnalyze = recommended.length > 0;
  const canSave = useSavedJobs().status === "ready";
  return (
    <Modal open={!!job} onClose={onClose} labelledBy="job-details-title">
      {job && (
        <div className={cx(s.modal, s.jobModal)} style={accent(areas[0]?.color ?? COLORS.brand)}>
          {job.company && <p className={s.jobCompany}>{job.company}</p>}
          <h3 id="job-details-title" className={s.jobModalTitle}>
            {job.title}
          </h3>
          <p className={s.jobPlace}>
            <Icon name="map" size={13} />
            {job.location ?? "Local não informado"}
            {published(job) && <span className={s.jobDot}>{published(job)}</span>}
          </p>
          <JobBadges job={job} />

          <div className={s.jobModalBlock}>
            <span className={s.modalLabel}>Descrição</span>
            <p className={s.jobModalText}>{job.description || "A empresa não enviou descrição."}</p>
            <p className={s.jobModalNote}>
              <Icon name="info" size={14} />
              Este é o resumo que a Adzuna envia. A descrição completa, os requisitos e a bolsa estão no site da vaga.
            </p>
          </div>

          {job.skills.length > 0 && (
            <div className={s.jobModalBlock}>
              <span className={s.modalLabel}>O que a vaga pede</span>
              <div className={s.tags}>
                {job.skills.map((sk) => (
                  <span key={sk.label} className={cx(s.tag, s.tagLg)}>
                    {sk.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {areas.length > 0 && (
            <div className={s.jobModalBlock}>
              <span className={s.modalLabel}>Áreas</span>
              <p className={s.jobModalText}>
                {areas.map((a) => a.title).join(" · ")}
                {matched.length > 0 && <> — {matched.length === 1 ? "recomendada" : "recomendadas"} na sua avaliação.</>}
              </p>
            </div>
          )}

          <div className={s.jobModalActions}>
            {(canSave || canAnalyze) && (
              <div className={s.modalActions}>
                <SaveJobButton source="adzuna" id={job.id} data={savedData(job)} full />
                {canAnalyze && (
                  <Button variant="outline" full onClick={() => analyzeJob(job)}>
                    <Icon name="chart" size={16} />
                    Analisar com meu perfil
                  </Button>
                )}
              </div>
            )}
            <Button href={job.url} full>
              Candidatar-se no site da vaga
              <Icon name="external" size={15} />
            </Button>
            <AdzunaMark />
          </div>
        </div>
      )}
    </Modal>
  );
}

/**
 * Estágios do mercado com filtros. Aparece na aba Vagas do painel e na página pública /vagas, que tem o
 * próprio título (heading=false). Para visitantes, `recommended` vem vazio e o filtro de perfil some.
 */
export function MarketJobs({ recommended, heading = true }: { recommended: AreaId[]; heading?: boolean }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [filters, setFiltersState] = useState<Filters>(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    // Rota pública e sem token, para a CDN da Vercel poder guardar a resposta.
    api<JobsResponse>("/jobs/internships")
      .then((data) => active && setState({ status: "ready", data }))
      .catch((e) => active && setState({ status: "error", message: e instanceof ApiError ? e.message : "Não foi possível buscar as vagas." }));
    return () => {
      active = false;
    };
  }, [attempt]);

  const jobs = useMemo(() => {
    if (state.status !== "ready") return [];
    // O backend já manda as da região primeiro e as mais novas antes; dentro disso, as que combinam com o perfil sobem.
    return state.data.jobs
      .map((job) => enrich(job, recommended))
      .sort((a, b) => Number(b.regional) - Number(a.regional) || Number(b.match) - Number(a.match));
  }, [state, recommended]);

  // Vagas por local; os estados, do que tem mais vagas para o que tem menos.
  const places = useMemo<Places>(() => {
    const count = new Map<string, number>();
    for (const job of jobs) if (job.state) count.set(job.state, (count.get(job.state) ?? 0) + 1);
    return {
      regiao: jobs.filter((j) => j.regional).length,
      remoto: jobs.filter((j) => j.remote).length,
      states: [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")),
    };
  }, [jobs]);

  const filtered = jobs.filter((job) => matches(job, filters));
  const filtering = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const setFilters = (f: Filters) => {
    setFiltersState(f);
    setShown(PAGE);
  };
  const recommendedTitles = AREAS.filter((a) => recommended.includes(a.id))
    .map((a) => a.title)
    .join(" ou ");

  const ready = state.status === "ready" && state.data.configured;

  return (
    <>
      <section
        className={cx(s.oppSection, s.jobsSection)}
        aria-labelledby={heading ? "market-jobs-title" : undefined}
        aria-label={heading ? undefined : "Estágios em tecnologia no mercado"}
      >
        {heading && (
          <div className={s.oppHead}>
            <div>
              <h2 id="market-jobs-title">Estágios em tecnologia no mercado</h2>
              <p className={s.oppSub}>Vagas recentes de outros sites, as de Petrolina e Juazeiro primeiro.</p>
            </div>
          </div>
        )}

        {ready && jobs.length > 0 && (
          <>
            <FilterBar filters={filters} setFilters={setFilters} places={places} recommendedTitles={recommendedTitles} />
            <div className={s.jobCount} aria-live="polite">
              <span>
                {filtering ? `${filtered.length} de ${jobs.length} vagas` : `${jobs.length} ${jobs.length === 1 ? "vaga" : "vagas"}`}
              </span>
              {filtering && (
                <button type="button" className={s.jobClear} onClick={() => setFilters(NO_FILTERS)}>
                  <Icon name="x" size={14} />
                  Limpar filtros
                </button>
              )}
            </div>
          </>
        )}

        {state.status === "loading" && (
          <div className={s.oppGrid} aria-busy="true" aria-label="Buscando vagas">
            {[0, 1, 2].map((i) => (
              <div key={i} className={s.jobSkeleton} />
            ))}
          </div>
        )}

        {state.status === "error" && (
          <div className={s.empty} role="alert">
            <Icon name="info" size={18} />
            <span className={s.emptyText}>{state.message}</span>
            <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
              Tentar de novo
            </Button>
          </div>
        )}

        {state.status === "ready" && !state.data.configured && (
          <p className={s.empty}>
            <Icon name="briefcase" size={18} />
            As vagas de outros sites ainda não estão disponíveis.
          </p>
        )}

        {ready && filtered.length === 0 && (
          <p className={s.empty}>
            {jobs.length ? "Nenhuma vaga com esses filtros." : "Nenhum estágio em tecnologia encontrado agora. Volte em algumas horas."}
          </p>
        )}

        {ready && filtered.length > 0 && (
          <div className={s.oppGrid}>
            {filtered.slice(0, shown).map((job) => (
              <JobCard key={job.id} job={job} onDetails={() => setOpenId(job.id)} />
            ))}
          </div>
        )}

        {ready && filtered.length > shown && (
          <Button variant="ghost" onClick={() => setShown((n) => n + PAGE)} className={s.jobMore}>
            Mostrar mais vagas ({filtered.length - shown})
          </Button>
        )}
      </section>

      <JobDetails job={jobs.find((j) => j.id === openId) ?? null} recommended={recommended} onClose={() => setOpenId(null)} />

      {ready && jobs.length > 0 && (
        <Disclaimer>
          Vagas de outros sites, reunidas pela Adzuna. A candidatura é feita no site da vaga: confira requisitos, bolsa e prazos com a
          empresa.
        </Disclaimer>
      )}
    </>
  );
}
