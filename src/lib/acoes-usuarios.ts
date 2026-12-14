"use server";

import { randomInt, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { AdminAction } from "@/generated/prisma/enums";
import { ehAdmin } from "./admin";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";
import { arroba } from "@/lib/arroba";

// Só administrador, nunca na própria conta nem na de outro administrador
// (para mexer num admin, primeiro é preciso tirar o cargo dele).
// Sem "export": o que é exportado aqui vira endereço público.
async function conferir(alvoId: string) {
  if (!(await ehAdmin()) || typeof alvoId !== "string") return null;
  const sessao = await obterSessao();
  if (!sessao || sessao.user.id === alvoId) return null;
  const alvo = await prisma.user.findUnique({
    where: { id: alvoId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      papel: true,
    },
  });
  if (!alvo || alvo.papel === "ADMIN") return null;
  return { admin: sessao.user, alvo };
}

type Permitido = NonNullable<Awaited<ReturnType<typeof conferir>>>;

async function registrar(
  { admin, alvo }: Permitido,
  action: AdminAction,
  detail?: string,
) {
  await prisma.adminLog.create({
    data: {
      adminId: admin.id,
      adminName: arroba(admin),
      targetId: alvo.id,
      targetName: arroba(alvo),
      action,
      detail,
    },
  });
  revalidatePath("/", "layout");
}

// Letras e números que não se confundem (sem 0/O, 1/l/I)
const ALFABETO = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// A senha é devolvida uma única vez; o banco só guarda o hash
export async function gerarSenhaTemporaria(
  alvoId: string,
): Promise<{ ok: true; senha: string } | { ok: false }> {
  const permitido = await conferir(alvoId);
  if (!permitido) return { ok: false };
  const userId = permitido.alvo.id;

  const senha = Array.from(
    { length: 12 },
    () => ALFABETO[randomInt(ALFABETO.length)],
  ).join("");
  // O mesmo hash que o Better Auth usa, para o login reconhecer
  const hash = await (await auth.$context).password.hash(senha);

  const conta = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
    select: { id: true },
  });
  if (conta) {
    await prisma.account.update({
      where: { id: conta.id },
      data: { password: hash },
    });
  } else {
    // Quem só entrava pelo Discord passa a poder entrar também com senha
    await prisma.account.create({
      data: {
        id: randomUUID(),
        userId,
        accountId: userId,
        providerId: "credential",
        password: hash,
      },
    });
  }
  // Derruba os acessos abertos e os links de redefinição pendentes
  await prisma.session.deleteMany({ where: { userId } });
  await prisma.verification.deleteMany({ where: { value: userId } });
  await registrar(permitido, "TEMP_PASSWORD");

  return { ok: true, senha };
}

export async function trocarEmail(
  alvoId: string,
  novo: string,
): Promise<{ ok: true } | { ok: false; erro: "negado" | "invalido" | "emUso" }> {
  const permitido = await conferir(alvoId);
  if (!permitido) return { ok: false, erro: "negado" };

  const email = typeof novo === "string" ? novo.trim().toLowerCase() : "";
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, erro: "invalido" };
  }
  const { id, email: antigo } = permitido.alvo;
  const dono = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (dono) return { ok: false, erro: "emUso" };

  await prisma.user.update({
    where: { id },
    data: { email, emailVerified: false },
  });
  // Um link de redefinição mandado ao e-mail antigo não pode continuar valendo
  await prisma.verification.deleteMany({ where: { value: id } });
  await registrar(permitido, "EMAIL_CHANGED", `${antigo} → ${email}`);

  return { ok: true };
}

export async function desconectarUsuario(
  alvoId: string,
): Promise<{ ok: boolean }> {
  const permitido = await conferir(alvoId);
  if (!permitido) return { ok: false };
  await prisma.session.deleteMany({ where: { userId: permitido.alvo.id } });
  await registrar(permitido, "SIGNED_OUT");
  return { ok: true };
}

export async function definirBloqueio(
  alvoId: string,
  bloquear: boolean,
): Promise<{ ok: boolean }> {
  const permitido = await conferir(alvoId);
  if (!permitido || typeof bloquear !== "boolean") return { ok: false };
  const { id } = permitido.alvo;

  await prisma.user.update({
    where: { id },
    data: { blockedAt: bloquear ? new Date() : null },
  });
  if (bloquear) await prisma.session.deleteMany({ where: { userId: id } });
  await registrar(permitido, bloquear ? "BLOCKED" : "UNBLOCKED");

  return { ok: true };
}
