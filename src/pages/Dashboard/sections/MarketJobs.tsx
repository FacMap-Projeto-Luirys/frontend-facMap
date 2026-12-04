import { useEffect, useMemo, useState } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { AREAS, COLORS, JOB_SKILLS, type AreaId } from "../../../data/content";
import { accent, cx } from "../../../utils/accent";
import { api, ApiError } from "../../../utils/api";
import { hasKeyword, normalize } from "../../../utils/text";
import { Disclaimer } from "./shared";
import s from "../Dashboard.module.css";

/** Estágio em tecnologia de outro site, como o backend devolve (GET /jobs/internships, dados da Adzuna). */
type ExternalJob = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string;
  url: string;
  created: string | null;
  remote: boolean;
  regional: boolean;
};
type JobsResponse = { configured: boolean; fetched_at: string | null; jobs: ExternalJob[] };

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: JobsResponse };
type Filter = "todas" | "recomendadas" | "regiao" | "remoto";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "todas", label: "Todas" },
  { key: "recomendadas", label: "Para você" },
  { key: "regiao", label: "Na região" },
  { key: "remoto", label: "Remotas" },
];
const PAGE = 9;
/** Os termos de uso da Adzuna pedem a palavra "Adzuna" em cada vaga, com link para o site local. */
const ADZUNA_URL = "https://www.adzuna.com.br";

/** Habilidades do "Analisar vaga" encontradas no título e na descrição: dão as áreas da vaga. */
function skillsOf(job: ExternalJob) {
  const text = normalize(`${job.title} ${job.description}`);
  return JOB_SKILLS.filter((sk) => sk.keywords.some((kw) => hasKeyword(text, normalize(kw))));
}

/** "hoje", "ontem", "há 5 dias" ou a data, para vagas com mais de um mês. */
function since(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (Number.isNaN(days)) return null;
  if (days <= 0) return "Publicada hoje";
  if (days === 1) return "Publicada ontem";
  if (days <= 30) return `Publicada há ${days} dias`;
  return `Publicada em ${date.toLocaleDateString("pt-BR")}`;
}

export function MarketJobs({ recommended }: { recommended: AreaId[] }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<Filter>("todas");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    api<JobsResponse>("/jobs/internships", { auth: true })
      .then((data) => active && setState({ status: "ready", data }))
      .catch((e) => active && setState({ status: "error", message: e instanceof ApiError ? e.message : "Não foi possível buscar as vagas." }));
    return () => {
      active = false;
    };
  }, [attempt]);

  const jobs = useMemo(() => {
    if (state.status !== "ready") return [];
    const list = state.data.jobs.map((job) => {
      const skills = skillsOf(job);
      const areas = [...new Set(skills.map((sk) => sk.area))];
      return { ...job, skills, areas, match: areas.some((a) => recommended.includes(a)) };
    });
    // O backend já manda as da região primeiro e as mais novas antes; dentro disso, as que combinam com o perfil sobem.
    return list.sort((a, b) => Number(b.regional) - Number(a.regional) || Number(b.match) - Number(a.match));
  }, [state, recommended]);

  const filtered = jobs.filter((job) => {
    if (filter === "recomendadas") return job.match;
    if (filter === "regiao") return job.regional;
    if (filter === "remoto") return job.remote;
    return true;
  });

  const chooseFilter = (key: Filter) => {
    setFilter(key);
    setShown(PAGE);
  };

  const ready = state.status === "ready" && state.data.configured;

  return (
    <>
      <section className={s.oppSection} aria-labelledby="market-jobs-title">
        <div className={s.oppHead}>
          <div>
            <h2 id="market-jobs-title">Estágios em tecnologia no mercado</h2>
            <p className={s.oppSub}>
              {ready
                ? `${jobs.length} ${jobs.length === 1 ? "vaga recente" : "vagas recentes"} de outros sites, as de Petrolina e Juazeiro primeiro.`
                : "Vagas recentes de outros sites, as de Petrolina e Juazeiro primeiro."}
            </p>
          </div>
          {ready && jobs.length > 0 && (
            <div className={cx(s.filters, s.filtersWrap)} role="tablist" aria-label="Filtrar estágios do mercado">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  role="tab"
                  aria-selected={filter === f.key}
                  className={cx(s.filter, filter === f.key && s.filterActive)}
                  onClick={() => chooseFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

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
          <p className={s.empty}>{jobs.length ? "Nenhuma vaga neste filtro." : "Nenhum estágio em tecnologia encontrado agora. Volte em algumas horas."}</p>
        )}

        {ready && filtered.length > 0 && (
          <div className={s.oppGrid}>
            {filtered.slice(0, shown).map((job) => {
              const mainArea = AREAS.find((a) => a.id === job.areas[0]);
              const published = since(job.created);
              return (
                <article key={job.id} className={cx(s.oppCard, s.jobCard)} style={accent(mainArea?.color ?? COLORS.brand)}>
                  {job.company && <p className={s.jobCompany}>{job.company}</p>}
                  <h3 className={s.jobTitle}>{job.title}</h3>
                  <p className={s.jobPlace}>
                    <Icon name="map" size={13} />
                    {job.location ?? "Local não informado"}
                  </p>
                  {(job.regional || job.remote || job.match) && (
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
                  )}
                  {job.description && <p className={s.jobDesc}>{job.description}</p>}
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
                    <span>{published}</span>
                    <span className={s.jobSource}>
                      via
                      <a className={s.adzuna} href={ADZUNA_URL} target="_blank" rel="noopener noreferrer">
                        Adzuna
                      </a>
                    </span>
                  </div>
                  <Button href={job.url} variant="outline" full size="sm" className={s.oppBtn}>
                    Ver vaga
                    <Icon name="external" size={14} />
                  </Button>
                </article>
              );
            })}
          </div>
        )}

        {ready && filtered.length > shown && (
          <Button variant="ghost" onClick={() => setShown((n) => n + PAGE)} className={s.jobMore}>
            Mostrar mais vagas ({filtered.length - shown})
          </Button>
        )}
      </section>

      {ready && jobs.length > 0 && (
        <Disclaimer>
          Vagas de outros sites, reunidas pela Adzuna. A candidatura é feita no site da vaga: confira requisitos, bolsa e prazos com a
          empresa.
        </Disclaimer>
      )}
    </>
  );
}
