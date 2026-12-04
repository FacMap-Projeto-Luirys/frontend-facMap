import { DASHBOARD_NAV } from "../../../data/content";
import { navigate } from "../../../router";

/**
 * "Analisar com meu perfil": leva o texto de uma vaga (da lista de estágios ou das salvas) para a aba Analisar.
 * Vai pelo sessionStorage para sobreviver à troca de rota; a aba lê, analisa e apaga.
 */
const KEY = "facmap:analyze";
const ANALYZE_PATH = DASHBOARD_NAV.find((item) => item.id === "vaga")!.path;

export function analyzeText(text: string) {
  try {
    window.sessionStorage.setItem(KEY, text);
  } catch {
    /* storage bloqueado: a aba abre vazia */
  }
  navigate(ANALYZE_PATH);
}

/** Lê sem apagar: o React pode chamar o inicializador do estado duas vezes em desenvolvimento. */
export function peekJobToAnalyze(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearJobToAnalyze() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignora */
  }
}
