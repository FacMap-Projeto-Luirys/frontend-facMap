import { useState } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { useSavedJobs, type SavedJob } from "../../../context/SavedJobsContext";
import { AREAS, COLORS, OPPORTUNITIES } from "../../../data/content";
import { JOB_MODES, MARKET_JOBS } from "../../../data/jobs";
import { accent } from "../../../utils/accent";
import { analyzeText } from "./analyzeHandoff";
import { analyzeMarketJob, JobModal } from "./MarketJobs";
import { OpportunityModal, SaveJobButton, useRecommendedAreas } from "./shared";
import s from "../Dashboard.module.css";

const savedOn = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

type Open = { source: SavedJob["source"]; id: string } | null;

function SavedRow({ job, onDetails }: { job: SavedJob; onDetails: () => void }) {
  // Mostra os dados atuais do catálogo; o que foi salvo só vale se a vaga sair dele.
  const opp = job.source === "facape" ? OPPORTUNITIES.find((o) => o.id === job.job_id) : undefined;
  const market = job.source === "mercado" ? MARKET_JOBS.find((j) => j.id === job.job_id) : undefined;
  const title = opp?.name ?? market?.title ?? job.title;
  const meta = [opp?.fullName ?? market?.company ?? job.company, job.source === "mercado" ? job.location : null].filter(Boolean).join(" · ");
  const color = opp?.color ?? AREAS.find((a) => a.id === market?.areas[0])?.color ?? COLORS.brand;
  const badge = opp
    ? { color: opp.badge, label: opp.category }
    : market
      ? { color: JOB_MODES[market.mode].badge, label: JOB_MODES[market.mode].label }
      : { color: "navy" as const, label: job.source === "facape" ? "FACAPE" : "Estágio" };

  return (
    <li className={s.savedItem} style={accent(color)}>
      <div className={s.savedBody}>
        <div className={s.savedTop}>
          <Badge color={badge.color}>{badge.label}</Badge>
          <span>Salva em {savedOn(job.saved_at)}</span>
        </div>
        <h3 className={s.savedTitle}>{title}</h3>
        {meta && <p className={s.savedMeta}>{meta}</p>}
      </div>
      <div className={s.savedActions}>
        {job.source === "mercado" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => (market ? analyzeMarketJob(market) : analyzeText([job.title, job.description].filter(Boolean).join("\n\n")))}
          >
            Analisar
          </Button>
        )}
        {(opp || market) && (
          <Button variant="outline" size="sm" onClick={onDetails}>
            Ver detalhes
          </Button>
        )}
        <SaveJobButton source={job.source} id={job.job_id} data={job} />
      </div>
    </li>
  );
}

/** Vagas que o aluno marcou (FACAPE e estágios), guardadas na conta. Some para quem não está logado. */
export function SavedJobs() {
  const { status, items, retry } = useSavedJobs();
  const recommended = useRecommendedAreas();
  const [open, setOpen] = useState<Open>(null);
  if (status === "off" || status === "loading") return null;

  const close = () => setOpen(null);

  return (
    <section className={s.oppSection} aria-labelledby="saved-jobs-title">
      <div className={s.oppHead}>
        <div>
          <h2 id="saved-jobs-title">
            Vagas salvas
            {items.length > 0 && <span className={s.savedCount}>{items.length}</span>}
          </h2>
          <p className={s.oppSub}>Ficam na sua conta: você encontra aqui em qualquer aparelho.</p>
        </div>
      </div>

      {status === "error" ? (
        <div className={s.empty} role="alert">
          <Icon name="info" size={18} />
          <span className={s.emptyText}>Não foi possível carregar suas vagas salvas.</span>
          <Button variant="outline" size="sm" onClick={retry}>
            Tentar de novo
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className={s.empty}>
          <Icon name="bookmark" size={18} />
          Nenhuma vaga salva ainda. Toque no marcador de uma vaga, aqui embaixo, para guardá-la.
        </p>
      ) : (
        <ul className={s.savedList}>
          {items.map((job) => (
            <SavedRow key={`${job.source}:${job.job_id}`} job={job} onDetails={() => setOpen({ source: job.source, id: job.job_id })} />
          ))}
        </ul>
      )}

      <OpportunityModal id={open?.source === "facape" ? open.id : null} onClose={close} />
      <JobModal id={open?.source === "mercado" ? open.id : null} recommended={recommended} onClose={close} />
    </section>
  );
}
