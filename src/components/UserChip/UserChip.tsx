import { useEffect, useId, useRef, useState } from "react";
import { useAssessment } from "../../context/AssessmentContext";
import { useAuth } from "../../context/AuthContext";
import { Link, navigate, ROUTES } from "../../router";
import { cx } from "../../utils/accent";
import { Icon } from "../Icon/Icon";
import s from "./UserChip.module.css";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

type Props = {
  /** Só o avatar (topo do painel no celular). */
  compact?: boolean;
  /** Para onde o menu abre: "up" quando o chip fica no pé da tela (rodapé da barra lateral). */
  placement?: "down" | "up";
  className?: string;
};

/** Avatar e nome do aluno; um clique abre o menu da conta (painel, configurações e sair). */
export function UserChip({ compact = false, placement = "down", className }: Props) {
  const { user, logout } = useAuth();
  const { completed, result } = useAssessment();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Fecha ao clicar fora, ao levar o foco para fora (Tab) e com Esc (devolvendo o foco ao botão).
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;

  const done = completed && !!result;
  const close = () => setOpen(false);
  const onLogout = () => {
    close();
    logout();
    navigate(ROUTES.home);
  };

  return (
    <div ref={ref} className={cx(s.chip, compact && s.compact, placement === "up" && s.up, className)}>
      <button
        ref={triggerRef}
        type="button"
        className={s.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Conta de ${user.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={s.avatar}>{initials(user.name)}</span>
        <span className={s.info}>
          <span className={s.name}>{user.name.split(" ")[0]}</span>
          <span className={s.email}>{user.email}</span>
        </span>
        <Icon name="chevronDown" size={16} className={s.chevron} />
      </button>

      {open && (
        <div id={menuId} className={s.menu}>
          <div className={s.menuHead}>
            <span className={s.menuName}>{user.name}</span>
            <span className={s.menuEmail}>{user.email}</span>
          </div>
          <Link to={done ? ROUTES.dashboard : ROUTES.profile} className={s.item} onClick={close}>
            <Icon name={done ? "home" : "compass"} size={17} />
            {done ? "Meu painel" : "Continuar avaliação"}
          </Link>
          <Link to={ROUTES.settings} className={s.item} onClick={close}>
            <Icon name="settings" size={17} />
            Configurações
          </Link>
          <span className={s.divider} role="separator" />
          <button type="button" className={cx(s.item, s.danger)} onClick={onLogout}>
            <Icon name="logout" size={17} />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
