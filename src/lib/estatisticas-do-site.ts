import { prisma } from "@/lib/prisma";

// Os números do site: só totais agregados, nada que identifique uma pessoa.

export type NumerosDoSite = {
  usuarios: number;
  novosUsuarios: number;
  ativos1d: number;
  ativos7d: number;
  ativos30d: number;
  jogosNoCatalogo: number;
  entradasBiblioteca: number;
  zerados: number;
  horasJogadas: number;
  avaliacoes: number;
  contasSteam: number;
  contasDiscord: number;
  contasGacha: number;
  pullsImportados: number;
};

const UM_DIA_EM_MS = 24 * 60 * 60 * 1000;
const FUSO = "America/Sao_Paulo";

// O dia de hoje no horário de Brasília, como "2026-12-12"
function diaDeHoje(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
}

// Calcula os números de agora, direto do banco (várias contagens em paralelo).
export async function calcularNumerosDoSite(): Promise<NumerosDoSite> {
  const agora = Date.now();
  // Início do dia em Brasília (UTC-3, o Brasil não usa mais horário de verão)
  const inicioDoDia = new Date(`${diaDeHoje()}T00:00:00-03:00`);

  const [
    usuarios,
    novosUsuarios,
    ativos1d,
    ativos7d,
    ativos30d,
    jogosNoCatalogo,
    entradasBiblioteca,
    zerados,
    soma,
    avaliacoes,
    contasSteam,
    contasDiscord,
    contasGacha,
    pullsImportados,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: inicioDoDia } } }),
    prisma.user.count({ where: { lastSeenAt: { gte: new Date(agora - UM_DIA_EM_MS) } } }),
    prisma.user.count({ where: { lastSeenAt: { gte: new Date(agora - 7 * UM_DIA_EM_MS) } } }),
    prisma.user.count({ where: { lastSeenAt: { gte: new Date(agora - 30 * UM_DIA_EM_MS) } } }),
    prisma.game.count(),
    prisma.libraryEntry.count(),
    prisma.libraryEntry.count({ where: { status: "COMPLETED" } }),
    prisma.libraryEntry.aggregate({ _sum: { minutesPlayed: true } }),
    prisma.libraryEntry.count({ where: { rating: { not: null } } }),
    prisma.externalAccount.count({ where: { provider: "STEAM" } }),
    prisma.account.count({ where: { providerId: "discord" } }),
    prisma.gachaAccount.count(),
    prisma.gachaPull.count(),
  ]);

  return {
    usuarios,
    novosUsuarios,
    ativos1d,
    ativos7d,
    ativos30d,
    jogosNoCatalogo,
    entradasBiblioteca,
    zerados,
    // Os minutos de todas as bibliotecas viram horas
    horasJogadas: Math.round((soma._sum.minutesPlayed ?? 0) / 60),
    avaliacoes,
    contasSteam,
    contasDiscord,
    contasGacha,
    pullsImportados,
  };
}

// Tira a "foto" de hoje: calcula os números e grava na tabela site_stat_daily.
// Se já existir a foto de hoje, ela é regravada com os números mais novos (upsert).
export async function registrarFotoDoDia(): Promise<{
  dia: string;
  numeros: NumerosDoSite;
}> {
  const dia = diaDeHoje();
  const numeros = await calcularNumerosDoSite();
  // A coluna é só data (sem hora): usamos meia-noite UTC do dia de Brasília
  const diaComoData = new Date(`${dia}T00:00:00.000Z`);

  await prisma.siteStatDaily.upsert({
    where: { dia: diaComoData },
    create: { dia: diaComoData, ...numeros },
    update: numeros,
  });

  return { dia, numeros };
}

const TRES_HORAS_EM_MS = 3 * 60 * 60 * 1000;

// Garante que existe a foto de hoje e que ela não está velha (mais de 3 horas).
// É chamada quando alguém logado abre o site (ver marcarPresenca): assim o histórico
// cresce sozinho, sem tarefa agendada. A foto do dia vai sendo atualizada e a última
// do dia fica como a do dia. Nunca derruba quem chamou: qualquer erro é ignorado.
export async function garantirFotoDeHoje(): Promise<void> {
  try {
    const dia = new Date(`${diaDeHoje()}T00:00:00.000Z`);
    const foto = await prisma.siteStatDaily.findUnique({
      where: { dia },
      select: { updatedAt: true },
    });
    if (foto && Date.now() - foto.updatedAt.getTime() < TRES_HORAS_EM_MS) return;
    await registrarFotoDoDia();
  } catch {
    // duas pessoas ao mesmo tempo podem tentar criar a foto: a segunda perde e tudo bem
  }
}
