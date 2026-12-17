export type Lang = 'es' | 'eu' | 'en';
export type LocalizedText = Record<Lang, string>;
export function copy(lang: Lang) {
  return (en: string, es: string, eu: string) => (lang === 'en' ? en : lang === 'es' ? es : eu);
}
export function localNumber(amount: number, lang: Lang) {
  return amount.toLocaleString(lang === 'en' ? 'en-GB' : lang === 'es' ? 'es-ES' : 'eu-ES');
}
export function formatEur(amount: number, lang: Lang, short = false) {
  const n = short && amount >= 1e6 ? localNumber(amount / 1e6, lang) + 'M' : localNumber(amount, lang);
  return lang === 'en' ? '€' + n : n + ' €';
}
