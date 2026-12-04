import { useState } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { useSavedJobs, type SavedJob } from "../../../context/SavedJobsContext";
import { COLORS, OPPORTUNITIES } from "../../../data/content";
import { accent } from "../../../utils/accent";
import { analyzeJob } from "./analyzeHandoff";
import { AdzunaMark } from "./MarketJobs";
import { OpportunityModal, SaveJobButton } from "./shared";
import s from "../Dashboard.module.css";

const savedOn = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function SavedRow({ job, onDetails }: { job: SavedJob; onDetails: () => void }) {
  // Da FACAPE: mostra os dados atuais do catálogo; o que foi salvo só vale se a oportunidade sair dele.
  const opp = job.source === "facape" ? OPPORTUNITIES.find((o) => o.id === job.job_id) : undefined;
  const title = opp?.name ?? job.title;
  const meta = [opp?.fullName ?? job.company, job.source === "adzuna" ? job.location : null].filter(Boolean).join(" · ");

  return (
    <li className={s.savedItem} style={accent(opp?.color ?? COLORS.brand)}>
      <div className={s.savedBody}>
        <div className={s.savedTop}>
          <Badge color={opp ? opp.badge : "navy"}>{opp ? opp.category : job.source === "facape" ? "FACAPE" : "Mercado"}</Badge>
          <span>Salva em {savedOn(job.saved_at)}</span>
          {job.source === "adzuna" && <AdzunaMark />}
        </div>
        <h3 className={s.savedTitle}>{title}</h3>
        {meta && <p className={s.savedMeta}>{meta}</p>}
      </div>
      <div className={s.savedActions}>
        {job.source === "facape"
          ? opp && (
              <Button variant="outline" size="sm" onClick={onDetails}>
                Ver detalhes
              </Button>
            )
          : (
              <>
                <Button variant="outline" size="sm" onClick={() => analyzeJob(job)}>
                  Analisar
                </Button>
                {job.url && (
                  <Button href={job.url} size="sm">
                    Abrir vaga
                    <Icon name="external" size={14} />
                  </Button>
                )}
              </>
            )}
        <SaveJobButton source={job.source} id={job.job_id} data={job} />
      </div>
    </li>
  );
}

/** Vagas que o aluno marcou (FACAPE e mercado), guardadas na conta. Some para quem não está logado. */
export function SavedJobs() {
  const { status, items, retry } = useSavedJobs();
  const [openOpp, setOpenOpp] = useState<string | null>(null);
  if (status === "off" || status === "loading") return null;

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
            <SavedRow key={`${job.source}:${job.job_id}`} job={job} onDetails={() => setOpenOpp(job.job_id)} />
          ))}
        </ul>
      )}

      <OpportunityModal id={openOpp} onClose={() => setOpenOpp(null)} />
    </section>
  );
}
