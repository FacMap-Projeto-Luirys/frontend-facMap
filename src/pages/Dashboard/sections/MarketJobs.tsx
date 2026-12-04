import { useId, useMemo, useState } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { Modal } from "../../../components/Modal/Modal";
import { useSavedJobs, type SavedJobData } from "../../../context/SavedJobsContext";
import { AREAS, COLORS, JOB_SKILLS, type AreaId } from "../../../data/content";
import { formatStipend, JOB_MODES, jobPlace, jobText, MARKET_JOBS, type MarketJob } from "../../../data/jobs";
import { accent, cx } from "../../../utils/accent";
import { hasKeyword, normalize } from "../../../utils/text";
import { analyzeText } from "./analyzeHandoff";
import { Disclaimer, SaveJobButton } from "./shared";
import s from "../Dashboard.module.css";

type Job = MarketJob & {
  skills: (typeof JOB_SKILLS)[number][];
  match: boolean;
  /** Texto normalizado para a busca. */
  search: string;
};

type Filters = {
  q: string;
  area: AreaId | "";
  place: "" | "petrolina" | "remoto";
  days: number;
  mine: boolean;
};
const NO_FILTERS: Filters = { q: "", area: "", place: "", days: 0, mine: false };

const PAGE = 9;

function enrich(job: MarketJob, recommended: AreaId[]): Job {
  const text = jobText(job);
  const norm = normalize(text);
  // Mesmas palavras-chave do "Analisar vaga": as tags do card batem com o que a análise mostra.
  // As das áreas da vaga primeiro, porque o card só mostra quatro ("Conhecer Git" numa vaga de cloud fica no fim).
  const inJob = (sk: (typeof JOB_SKILLS)[number]) => Number(job.areas.includes(sk.area));
  const skills = JOB_SKILLS.filter((sk) => sk.keywords.some((kw) => hasKeyword(norm, normalize(kw)))).sort((a, b) => inJob(b) - inJob(a));
  return {
    ...job,
    skills,
    match: job.areas.some((a) => recommended.includes(a)),
    search: normalize(`${job.company} ${jobPlace(job)} ${JOB_MODES[job.mode].label} ${text}`),
  };
}

/** O que guardar nas vagas salvas da conta. */
const savedData = (job: MarketJob): SavedJobData => ({
  title: job.title,
  company: job.company,
  location: jobPlace(job),
  url: null,
  description: job.summary,
});

/** "Analisar com meu perfil": leva o texto inteiro da vaga (atividades e requisitos) para a aba Analisar. */
export const analyzeMarketJob = (job: MarketJob) => analyzeText(jobText(job));

/** "Publicada hoje", "Publicada há 5 dias" ou a data, para vagas com mais de um mês. */
function published(job: MarketJob) {
  if (job.daysAgo === 0) return "Publicada hoje";
  if (job.daysAgo === 1) return "Publicada ontem";
  if (job.daysAgo <= 30) return `Publicada há ${job.daysAgo} dias`;
  return `Publicada em ${new Date(Date.now() - job.daysAgo * 86_400_000).toLocaleDateString("pt-BR")}`;
}

function matches(job: Job, f: Filters) {
  if (f.mine && !job.match) return false;
  if (f.area && !job.areas.includes(f.area)) return false;
  if (f.place === "remoto" && job.mode !== "remoto") return false;
  if (f.place === "petrolina" && job.mode === "remoto") return false;
  if (f.days && job.daysAgo > f.days) return false;
  if (f.q.trim()) return normalize(f.q).trim().split(/\s+/).every((word) => job.search.includes(word));
  return true;
}

function JobBadges({ job }: { job: Job }) {
  const mode = JOB_MODES[job.mode];
  return (
    <div className={s.jobBadges}>
      <Badge color={mode.badge}>{mode.label}</Badge>
      {job.match && (
        <span className={s.matchTag}>
          <Icon name="star" size={12} />
          Combina com seu perfil
        </span>
      )}
    </div>
  );
}

function FilterBar({ filters, setFilters, places, recommendedTitles }: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  places: { petrolina: number; remoto: number };
  recommendedTitles: string;
}) {
  const id = useId();
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters({ ...filters, [key]: value });
  return (
    <div className={s.jobFilters} role="search" aria-label="Filtrar estágios">
      <div className={cx(s.jobField, s.jobSearch)}>
        <label htmlFor={`${id}-q`} className={s.jobFieldLabel}>
          Buscar
        </label>
        <span className={s.jobInput}>
          <Icon name="search" size={16} />
          <input
            id={`${id}-q`}
            type="search"
            placeholder="Cargo, empresa ou tecnologia"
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
        <select id={`${id}-place`} className={s.jobSelect} value={filters.place} onChange={(e) => set("place", e.target.value as Filters["place"])}>
          <option value="">Todos os locais</option>
          <option value="petrolina">Petrolina ({places.petrolina})</option>
          <option value="remoto">Remotas ({places.remoto})</option>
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

function JobCard({ job, canAnalyze, onDetails }: { job: Job; canAnalyze: boolean; onDetails: () => void }) {
  const mainArea = AREAS.find((a) => a.id === job.areas[0]);
  return (
    <article className={cx(s.oppCard, s.jobCard)} style={accent(mainArea?.color ?? COLORS.brand)}>
      <div className={s.jobHead}>
        <div className={s.jobHeadText}>
          <p className={s.jobCompany}>{job.company}</p>
          <h3 className={s.jobTitle}>{job.title}</h3>
        </div>
        <SaveJobButton source="mercado" id={job.id} data={savedData(job)} />
      </div>
      <p className={s.jobPlace}>
        <Icon name="map" size={13} />
        {jobPlace(job)}
      </p>
      <JobBadges job={job} />
      <p className={s.jobDesc}>{job.summary}</p>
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
        <span className={s.jobPay}>
          {formatStipend(job.stipend)} · {job.hours}h/semana
        </span>
      </div>
      <div className={s.jobActions}>
        {canAnalyze && (
          <Button variant="outline" size="sm" onClick={() => analyzeMarketJob(job)}>
            Analisar
          </Button>
        )}
        <Button size="sm" onClick={onDetails}>
          Ver detalhes
        </Button>
      </div>
    </article>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={s.jobModalBlock}>
      <span className={s.modalLabel}>{title}</span>
      <ul className={s.jobList}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Detalhes de uma vaga do mercado. Usado pelos cards e pela lista de vagas salvas.
 * Para visitantes, `recommended` vem vazio: sem "combina com seu perfil" e sem o botão de analisar.
 */
export function JobModal({ id, recommended, onClose }: { id: string | null; recommended: AreaId[]; onClose: () => void }) {
  const base = MARKET_JOBS.find((j) => j.id === id);
  const job = base ? enrich(base, recommended) : null;
  const areas = job ? job.areas.map((id) => AREAS.find((a) => a.id === id)!) : [];
  const matched = areas.filter((a) => recommended.includes(a.id));
  // Analisar compara com as áreas da avaliação: só para quem já fez.
  const canAnalyze = recommended.length > 0;
  const canSave = useSavedJobs().status === "ready";
  return (
    <Modal open={!!job} onClose={onClose} labelledBy="job-details-title">
      {job && (
        <div className={cx(s.modal, s.jobModal)} style={accent(areas[0]?.color ?? COLORS.brand)}>
          <p className={s.jobCompany}>{job.company}</p>
          <h3 id="job-details-title" className={s.jobModalTitle}>
            {job.title}
          </h3>
          <p className={s.jobPlace}>
            <Icon name="map" size={13} />
            {jobPlace(job)}
            <span className={s.jobDot}>{published(job)}</span>
          </p>
          <JobBadges job={job} />

          <dl className={s.jobFacts}>
            <div>
              <dt>Bolsa</dt>
              <dd>{formatStipend(job.stipend)}/mês</dd>
            </div>
            <div>
              <dt>Carga horária</dt>
              <dd>{job.hours}h/semana</dd>
            </div>
            <div>
              <dt>Modalidade</dt>
              <dd>{JOB_MODES[job.mode].label}</dd>
            </div>
          </dl>

          <div className={s.jobModalBlock}>
            <span className={s.modalLabel}>Sobre a vaga</span>
            <p className={s.jobModalText}>{job.summary}</p>
          </div>
          <ListBlock title="O que você vai fazer" items={job.activities} />
          <ListBlock title="Requisitos" items={job.requirements} />
          <ListBlock title="Diferenciais" items={job.extras} />

          {job.skills.length > 0 && (
            <div className={s.jobModalBlock}>
              <span className={s.modalLabel}>Habilidades que a vaga pede</span>
              <div className={s.tags}>
                {job.skills.map((sk) => (
                  <span key={sk.label} className={cx(s.tag, s.tagLg)}>
                    {sk.label}
                  </span>
                ))}
              </div>
              <p className={s.jobModalAreas}>
                {areas.map((a) => a.title).join(" · ")}
                {matched.length > 0 && <> — {matched.length === 1 ? "recomendada" : "recomendadas"} na sua avaliação.</>}
              </p>
            </div>
          )}

          <div className={s.jobModalBlock}>
            <span className={s.modalLabel}>Sobre a empresa</span>
            <p className={s.jobModalText}>{job.about}</p>
          </div>

          <div className={s.modalWarn}>
            Vaga fictícia, criada para demonstrar o FacMap: a empresa não existe e não há processo seletivo.
          </div>

          <div className={s.jobModalActions}>
            {(canSave || canAnalyze) && (
              <div className={s.modalActions}>
                <SaveJobButton source="mercado" id={job.id} data={savedData(job)} full />
                {canAnalyze && (
                  <Button variant="outline" full onClick={() => analyzeMarketJob(job)}>
                    <Icon name="chart" size={16} />
                    Analisar com meu perfil
                  </Button>
                )}
              </div>
            )}
            <Button full onClick={onClose}>
              Entendido
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/**
 * Estágios em tecnologia (fictícios) em Petrolina e remotos, com filtros. Aparece na aba Vagas do painel e na
 * página pública /vagas, que tem o próprio título (heading=false). Para visitantes, `recommended` vem vazio
 * e o filtro de perfil some.
 */
export function MarketJobs({ recommended, heading = true }: { recommended: AreaId[]; heading?: boolean }) {
  const [filters, setFiltersState] = useState<Filters>(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);

  // As que combinam com o perfil primeiro; dentro disso, as mais novas.
  const jobs = useMemo(
    () => MARKET_JOBS.map((job) => enrich(job, recommended)).sort((a, b) => Number(b.match) - Number(a.match) || a.daysAgo - b.daysAgo),
    [recommended],
  );
  const places = useMemo(
    () => ({ petrolina: jobs.filter((j) => j.mode !== "remoto").length, remoto: jobs.filter((j) => j.mode === "remoto").length }),
    [jobs],
  );

  const filtered = jobs.filter((job) => matches(job, filters));
  const filtering = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const setFilters = (f: Filters) => {
    setFiltersState(f);
    setShown(PAGE);
  };
  const recommendedTitles = AREAS.filter((a) => recommended.includes(a.id))
    .map((a) => a.title)
    .join(" ou ");
  const canAnalyze = recommended.length > 0;

  return (
    <>
      <section
        className={cx(s.oppSection, s.jobsSection)}
        aria-labelledby={heading ? "market-jobs-title" : undefined}
        aria-label={heading ? undefined : "Estágios em tecnologia"}
      >
        {heading && (
          <div className={s.oppHead}>
            <div>
              <h2 id="market-jobs-title">Estágios em tecnologia</h2>
              <p className={s.oppSub}>Vagas de exemplo em Petrolina e remotas, as que combinam com o seu perfil primeiro.</p>
            </div>
          </div>
        )}

        <FilterBar filters={filters} setFilters={setFilters} places={places} recommendedTitles={recommendedTitles} />
        <div className={s.jobCount} aria-live="polite">
          <span>{filtering ? `${filtered.length} de ${jobs.length} vagas` : `${jobs.length} vagas`}</span>
          {filtering && (
            <button type="button" className={s.jobClear} onClick={() => setFilters(NO_FILTERS)}>
              <Icon name="x" size={14} />
              Limpar filtros
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className={s.empty}>Nenhuma vaga com esses filtros.</p>
        ) : (
          <div className={s.oppGrid}>
            {filtered.slice(0, shown).map((job) => (
              <JobCard key={job.id} job={job} canAnalyze={canAnalyze} onDetails={() => setOpenId(job.id)} />
            ))}
          </div>
        )}

        {filtered.length > shown && (
          <Button variant="ghost" onClick={() => setShown((n) => n + PAGE)} className={s.jobMore}>
            Mostrar mais vagas ({filtered.length - shown})
          </Button>
        )}
      </section>

      <JobModal id={openId} recommended={recommended} onClose={() => setOpenId(null)} />

      <Disclaimer>
        As vagas e as empresas desta lista são fictícias, criadas para demonstrar o FacMap. Para estágios de verdade, acompanhe os canais
        da FACAPE e os sites das empresas.
      </Disclaimer>
    </>
  );
}
