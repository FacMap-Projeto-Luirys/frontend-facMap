import { Button } from "../../components/Button/Button";
import { Icon } from "../../components/Icon/Icon";
import { Logo } from "../../components/Logo/Logo";
import { UserChip } from "../../components/UserChip/UserChip";
import { useAssessment } from "../../context/AssessmentContext";
import { useAuth } from "../../context/AuthContext";
import { Link, ROUTES } from "../../router";
import { MarketJobs } from "../Dashboard/sections/MarketJobs";
import { useRecommendedAreas } from "../Dashboard/sections/shared";
import s from "./Jobs.module.css";

/** Convite para a avaliação: sem ela, não há como dizer quais vagas combinam com o aluno. */
function ProfileInvite({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div className={s.invite}>
      <span className={s.inviteIcon}>
        <Icon name="star" size={18} />
      </span>
      <p>
        <b>Quais destas vagas combinam com você?</b>
        {loggedIn
          ? " Termine a avaliação e filtre só as vagas das áreas recomendadas para o seu perfil."
          : " Faça a avaliação do FacMap e filtre só as vagas das áreas recomendadas para o seu perfil."}
      </p>
      <Button to={loggedIn ? ROUTES.profile : ROUTES.signup} variant="outline" size="sm">
        {loggedIn ? "Continuar avaliação" : "Fazer a avaliação"}
      </Button>
    </div>
  );
}

/** Página pública de vagas (#/vagas), com link no menu da landing. */
export function Jobs() {
  const { user } = useAuth();
  const { completed, result } = useAssessment();
  const recommended = useRecommendedAreas();
  const done = !!user && completed && !!result;

  return (
    <div className={s.shell}>
      <header className={s.header}>
        <div className={s.headerInner}>
          <Logo subtitle={false} />
          {user ? (
            <UserChip />
          ) : (
            <nav className={s.guest} aria-label="Conta">
              <Link to={ROUTES.login} className={s.login}>
                Entrar
              </Link>
              <Button to={ROUTES.signup} size="sm" className={s.start}>
                Começar avaliação
              </Button>
            </nav>
          )}
        </div>
      </header>

      <main className={s.main}>
        <Link to={ROUTES.home} className={s.back}>
          <Icon name="chevronLeft" size={16} />
          Voltar à página inicial
        </Link>
        <div className={s.titleBlock}>
          <h1>Vagas</h1>
          <p>Estágios em tecnologia em Petrolina e remotos. Filtre por área, local e data, e abra cada vaga para ver bolsa, atividades e requisitos. As vagas são fictícias, criadas para demonstrar o FacMap.</p>
        </div>
        {!done && <ProfileInvite loggedIn={!!user} />}
        <MarketJobs recommended={done ? recommended : []} heading={false} />
      </main>
    </div>
  );
}
