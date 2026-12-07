"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { salvarSessao } from "@/app/(estudante)/cronometro/acoes";

// O estado fica no navegador: continua contando ao navegar, recarregar ou perder a conexão.
export type Sessao = { inicio: number; acumulado: number; desde: number | null; assunto: string };

const EVENTO = "cronometro";

function assinar(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

export const relogio = (s: number) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");

const decorrido = (s: Sessao, quando: number) =>
  Math.floor((s.acumulado + (s.desde ? Math.max(0, quando - s.desde) : 0)) / 1000);

export function useCronometro(usuario: string) {
  const chave = `cronometro:${usuario}`;
  const bruto = useSyncExternalStore(assinar, () => localStorage.getItem(chave), () => null);
  const sessao: Sessao | null = bruto ? JSON.parse(bruto) : null;
  const [agora, setAgora] = useState(0);
  const [mensagem, setMensagem] = useState("");
  const [salvando, iniciar] = useTransition();

  const rodando = !!sessao?.desde;
  useEffect(() => {
    if (!rodando) return;
    const tique = () => setAgora(Date.now());
    const primeiro = setTimeout(tique, 0);
    const id = setInterval(tique, 500);
    return () => {
      clearTimeout(primeiro);
      clearInterval(id);
    };
  }, [rodando]);

  function guardar(s: Sessao | null) {
    if (s) localStorage.setItem(chave, JSON.stringify(s));
    else localStorage.removeItem(chave);
    window.dispatchEvent(new Event(EVENTO));
  }

  function comecar(assunto: string) {
    const t = Date.now();
    setAgora(t);
    setMensagem("");
    guardar({ inicio: t, acumulado: 0, desde: t, assunto });
  }

  function alternar() {
    if (!sessao) return;
    // eslint-disable-next-line react-hooks/purity -- só roda no clique
    const t = Date.now();
    setAgora(t);
    guardar(
      sessao.desde
        ? { ...sessao, acumulado: sessao.acumulado + t - sessao.desde, desde: null }
        : { ...sessao, desde: t },
    );
  }

  function finalizar() {
    if (!sessao) return;
    // eslint-disable-next-line react-hooks/purity -- só roda no clique
    const segundos = decorrido(sessao, Date.now());
    if (segundos < 1) return guardar(null);
    // pausa antes de salvar: se falhar, o tempo continua guardado
    if (sessao.desde) alternar();
    iniciar(async () => {
      const ok = await salvarSessao(sessao.inicio, segundos, sessao.assunto).catch(() => false);
      if (ok) guardar(null);
      setMensagem(ok ? "Sessão registrada ✓" : "Não foi possível salvar. Seu tempo está guardado; tente de novo.");
    });
  }

  return {
    sessao,
    segundos: sessao ? decorrido(sessao, agora || sessao.desde || 0) : 0,
    mensagem,
    salvando,
    comecar,
    alternar,
    finalizar,
    mudarAssunto: (assunto: string) => sessao && guardar({ ...sessao, assunto }),
  };
}
