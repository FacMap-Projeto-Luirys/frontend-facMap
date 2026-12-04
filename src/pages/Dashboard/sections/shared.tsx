import { useState, type ReactNode } from "react";
import { Badge } from "../../../components/Badge/Badge";
import { Button } from "../../../components/Button/Button";
import { Icon } from "../../../components/Icon/Icon";
import { Modal } from "../../../components/Modal/Modal";
import { ProgressBar } from "../../../components/ProgressBar/ProgressBar";
import { useAssessment } from "../../../context/AssessmentContext";
import { useSavedJobs, type JobSource, type SavedJobData } from "../../../context/SavedJobsContext";
import { CHECKLIST, COLORS, OPPORTUNITIES, type AreaId, type Opportunity } from "../../../data/content";
import { accent, cx } from "../../../utils/accent";
import s from "../Dashboard.module.css";

/** Áreas recomendadas pela avaliação (as de maior afinidade). */
export function useRecommendedAreas(): AreaId[] {
  const { result } = useAssessment();
  return (result?.recommendations ?? []).map((r) => r.area);
}

export function SectionHead({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className={s.hero}>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

/** Diz onde o progresso da trilha está guardado (na conta, salvando, só neste navegador). */
export function ProgressSyncNote() {
  const { progressSync, checklistPending } = useAssessment();
  if (progressSync === "loading") return null;
  const [text, warn] =
    progressSync === "browser"
      ? ["Sem conexão com a sua conta: o progresso fica salvo neste navegador por enquanto.", true]
      : progressSync === "error"
        ? ["Não deu para salvar na sua conta agora. Tentamos de novo na próxima marcação.", true]
        : checklistPending
          ? ["Salvando na sua conta…", false]
          : ["Progresso salvo na sua conta", false];
  return (
    <p className={cx(s.syncNote, warn && s.syncWarn)}>
      <Icon name={warn ? "info" : "cloud"} size={14} />
      {text}
    </p>
  );
}

/** O que guardar de uma oportunidade da FACAPE nas vagas salvas. */
export const facapeJobData = (opp: Opportunity): SavedJobData => ({
  title: opp.name,
  company: opp.fullName,
  location: "FACAPE · Petrolina, PE",
  description: opp.desc,
});

/**
 * Marcador de "salvar vaga". Só aparece para quem está logado e com a lista carregada.
 * `full`: botão largo, para os modais; sem ele, só o ícone, para o canto dos cards.
 */
export function SaveJobButton({ source, id, data, full = false }: { source: JobSource; id: string; data: SavedJobData; full?: boolean }) {
  const { status, isSaved, toggle } = useSavedJobs();
  if (status !== "ready") return null;
  const saved = isSaved(source, id);
  const icon = <Icon name="bookmark" size={full ? 16 : 18} fill={saved ? "currentColor" : "none"} />;

  if (full) {
    return (
      <Button variant="outline" full aria-pressed={saved} onClick={() => toggle(source, id, data)}>
        {icon}
        {saved ? "Salva" : "Salvar vaga"}
      </Button>
    );
  }
  return (
    <button
      type="button"
      className={cx(s.saveBtn, saved && s.saveBtnOn)}
      aria-pressed={saved}
      aria-label={`Salvar vaga: ${data.title}`}
      title={saved ? "Tirar das vagas salvas" : "Salvar vaga"}
      onClick={() => toggle(source, id, data)}
    >
      {icon}
    </button>
  );
}

export function WeekChecklist({ syncNote = true }: { syncNote?: boolean }) {
  const { checklist, toggleChecklist } = useAssessment();
  const checkedCount = CHECKLIST.filter((i) => checklist[i.id]).length;
  const progress = Math.round((checkedCount / CHECKLIST.length) * 100);
  const weekDone = checkedCount === CHECKLIST.length;

  return (
    <section className={s.card}>
      <div className={s.cardHeadRow}>
        <div className={s.cardTitle}>
          <Icon name="star" size={16} color={COLORS.brand} />
          Minha semana
          <Badge color="brand">Git e GitHub</Badge>
        </div>
        <span className={cx(s.count, weekDone && s.countDone)}>
          {checkedCount}/{CHECKLIST.length}
        </span>
      </div>
      <ProgressBar pct={progress} color={weekDone ? COLORS.green : COLORS.brand} />
      <ul className={s.checklist}>
        {CHECKLIST.map((item) => {
          const done = !!checklist[item.id];
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                className={cx(s.checkItem, done && s.checkItemDone)}
                onClick={() => toggleChecklist(item.id)}
              >
                <span className={s.checkBox}>{done && <Icon name="check" size={12} color="white" strokeWidth={3} />}</span>
                {item.text}
              </button>
            </li>
          );
        })}
      </ul>
      {weekDone && <p className={s.weekDone}>Semana concluída! 🎉</p>}
      {syncNote && <ProgressSyncNote />}
    </section>
  );
}

export function OpportunityGrid({ items, recommended = [] }: { items: Opportunity[]; recommended?: AreaId[] }) {
  const [modalId, setModalId] = useState<string | null>(null);

  return (
    <>
      <div className={s.oppGrid}>
        {items.map((opp) => {
          const isMatch = opp.fit.some((a) => recommended.includes(a));
          return (
            <article key={opp.id} className={s.oppCard} style={accent(opp.color)}>
              <div className={s.oppTitleRow}>
                <h3>{opp.name}</h3>
                <Badge color={opp.badge}>{opp.category}</Badge>
                <span className={s.oppSave}>
                  <SaveJobButton source="facape" id={opp.id} data={facapeJobData(opp)} />
                </span>
              </div>
              <p className={s.oppFull}>{opp.fullName}</p>
              {isMatch && (
                <span className={s.matchTag}>
                  <Icon name="star" size={12} />
                  Combina com seu perfil
                </span>
              )}
              <p className={s.oppDesc}>{opp.desc}</p>
              <div className={s.tags}>
                {opp.skills.map((sk) => (
                  <span key={sk} className={s.tag}>
                    {sk}
                  </span>
                ))}
              </div>
              <div className={s.oppAreas}>
                <Icon name="layers" size={13} />
                {opp.areas.join(" · ")}
              </div>
              <Button variant="outline" full size="sm" onClick={() => setModalId(opp.id)} className={s.oppBtn}>
                Conhecer oportunidade
              </Button>
            </article>
          );
        })}
      </div>

      <OpportunityModal id={modalId} onClose={() => setModalId(null)} />
    </>
  );
}

/** Detalhes de uma oportunidade da FACAPE. Usado pelos cards e pela lista de vagas salvas. */
export function OpportunityModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const modalOpp = OPPORTUNITIES.find((o) => o.id === id) ?? null;
  return (
    <Modal open={!!modalOpp} onClose={onClose} labelledBy="opp-title">
      {modalOpp && (
        <div className={s.modal} style={accent(modalOpp.color)}>
          <Badge color={modalOpp.badge}>{modalOpp.category}</Badge>
          <h3 id="opp-title" className={s.modalTitle}>
            {modalOpp.name}
          </h3>
          <p className={s.modalSub}>{modalOpp.fullName}</p>
          <p className={s.modalText}>{modalOpp.detail}</p>
          <div className={s.modalBlock}>
            <span className={s.modalLabel}>O que você pode desenvolver</span>
            <div className={s.tags}>
              {modalOpp.skills.map((sk) => (
                <span key={sk} className={cx(s.tag, s.tagLg)}>
                  {sk}
                </span>
              ))}
            </div>
          </div>
          <div className={s.modalWarn}>As informações são ilustrativas. Confirme disponibilidade e requisitos com a FACAPE.</div>
          <div className={s.modalActions}>
            <SaveJobButton source="facape" id={modalOpp.id} data={facapeJobData(modalOpp)} full />
            <Button full onClick={onClose}>
              Entendido
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function Disclaimer({ children }: { children: ReactNode }) {
  return (
    <div className={s.disclaimer}>
      <Icon name="info" size={15} />
      <span>{children}</span>
    </div>
  );
}
