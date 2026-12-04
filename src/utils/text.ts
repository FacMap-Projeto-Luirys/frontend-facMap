/** Minúsculas e sem acentos, para comparar com as palavras-chave. */
export const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Procura a palavra inteira (evita achar "ia" dentro de "experiência", por exemplo). Os dois já normalizados. */
export const hasKeyword = (text: string, kw: string) => new RegExp(`(^|[^a-z0-9])${escapeRegex(kw)}($|[^a-z0-9])`).test(text);
