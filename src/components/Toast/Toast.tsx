import { Icon } from "../Icon/Icon";
import s from "./Toast.module.css";

/** Aviso curto no rodapé da tela (ex.: "Não foi possível salvar a vaga."). A região fica sempre no DOM para o leitor de tela anunciar. */
export function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  return (
    <div className={s.region} role="status" aria-live="polite">
      {message && (
        <div className={s.toast}>
          <Icon name="info" size={16} />
          <span>{message}</span>
          <button type="button" className={s.close} onClick={onClose} aria-label="Fechar aviso">
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
