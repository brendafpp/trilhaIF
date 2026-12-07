/**
 * O banco usa só <b> <i> <u> <sup> <sub>. Tudo é escapado e apenas essas
 * marcações exatas (sem atributos) são restauradas.
 */
export function textoRico(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)(b|i|u|sup|sub)&gt;/g, "<$1$2>");
}
