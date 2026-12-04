import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../components/Button/Button";
import { Icon } from "../../components/Icon/Icon";
import { Logo } from "../../components/Logo/Logo";
import { TextField } from "../../components/TextField/TextField";
import { UserChip } from "../../components/UserChip/UserChip";
import { useAssessment } from "../../context/AssessmentContext";
import { useAuth } from "../../context/AuthContext";
import { Link, ROUTES } from "../../router";
import s from "./Settings.module.css";

type Status = { kind: "error" | "success"; text: string } | null;

function Notice({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <div className={status.kind === "error" ? s.error : s.success} role={status.kind === "error" ? "alert" : "status"}>
      <Icon name={status.kind === "error" ? "info" : "check"} size={16} />
      {status.text}
    </div>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={s.card}>
      <div className={s.cardHead}>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {children}
    </section>
  );
}

function ProfileForm() {
  const { user, updateName } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<Status>(null);
  const [loading, setLoading] = useState(false);
  const unchanged = name.trim() === user?.name;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (name.trim().length < 3) return setError("Informe seu nome completo.");
    setError(undefined);
    setLoading(true);
    const err = await updateName(name.trim());
    setLoading(false);
    if (err) return setStatus({ kind: "error", text: err });
    setName(name.trim());
    setStatus({ kind: "success", text: "Nome atualizado." });
  }

  return (
    <Card title="Seus dados" text="O nome aparece no seu painel e no menu da conta.">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <Notice status={status} />
        <TextField
          label="Nome completo"
          icon="user"
          autoComplete="name"
          value={name}
          onValueChange={(v) => {
            setName(v);
            setStatus(null);
          }}
          error={error}
        />
        <TextField
          label="E-mail"
          type="email"
          icon="mail"
          value={user?.email ?? ""}
          onValueChange={() => {}}
          readOnly
          hint="É o e-mail que você usa para entrar. Ele não pode ser alterado."
        />
        <div className={s.formActions}>
          <Button type="submit" disabled={loading || unchanged}>
            {loading ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

type PasswordFields = { current: string; next: string; confirm: string };
const EMPTY_PASSWORDS: PasswordFields = { current: "", next: "", confirm: "" };

function PasswordForm() {
  const { changePassword } = useAuth();
  const [fields, setFields] = useState<PasswordFields>(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<Partial<PasswordFields>>({});
  const [status, setStatus] = useState<Status>(null);
  const [loading, setLoading] = useState(false);

  const set = (key: keyof PasswordFields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setStatus(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Partial<PasswordFields> = {};
    if (!fields.current) next.current = "Informe sua senha atual.";
    if (fields.next.length < 6) next.next = "A nova senha precisa ter pelo menos 6 caracteres.";
    else if (fields.next === fields.current) next.next = "A nova senha precisa ser diferente da atual.";
    if (fields.confirm !== fields.next) next.confirm = "As senhas não coincidem.";
    setErrors(next);
    setStatus(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    const err = await changePassword(fields.current, fields.next);
    setLoading(false);
    if (err) return setStatus({ kind: "error", text: err });
    setFields(EMPTY_PASSWORDS);
    setStatus({ kind: "success", text: "Senha alterada. Use a nova senha no próximo login." });
  }

  return (
    <Card title="Senha" text="Para trocar, confirme a senha que você usa hoje.">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <Notice status={status} />
        <TextField
          label="Senha atual"
          type="password"
          icon="lock"
          autoComplete="current-password"
          value={fields.current}
          onValueChange={set("current")}
          error={errors.current}
        />
        <div className={s.row}>
          <TextField
            label="Nova senha"
            type="password"
            icon="lock"
            autoComplete="new-password"
            placeholder="Mínimo de 6 caracteres"
            value={fields.next}
            onValueChange={set("next")}
            error={errors.next}
          />
          <TextField
            label="Confirmar nova senha"
            type="password"
            icon="lock"
            autoComplete="new-password"
            value={fields.confirm}
            onValueChange={set("confirm")}
            error={errors.confirm}
          />
        </div>
        <div className={s.formActions}>
          <Button type="submit" disabled={loading}>
            {loading ? "Alterando..." : "Alterar senha"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function Settings() {
  const { completed, result } = useAssessment();
  const done = completed && !!result;

  return (
    <div className={s.shell}>
      <header className={s.header}>
        <div className={s.headerInner}>
          <Logo />
          <UserChip />
        </div>
      </header>

      <main className={s.main}>
        <Link to={done ? ROUTES.dashboard : ROUTES.profile} className={s.back}>
          <Icon name="chevronLeft" size={16} />
          {done ? "Voltar ao painel" : "Voltar à avaliação"}
        </Link>
        <div className={s.titleBlock}>
          <h1>Configurações da conta</h1>
          <p>Atualize seu nome e sua senha.</p>
        </div>
        <ProfileForm />
        <PasswordForm />
      </main>
    </div>
  );
}
