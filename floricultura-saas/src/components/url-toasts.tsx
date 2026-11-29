"use client";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "./toast";

/** Mostra avisos vindos na URL (ex.: depois de confirmar o e-mail) e limpa o parâmetro. */
const MESSAGES: Record<string, () => void> = {
  bemvindo: () => toast.success("E-mail confirmado!", { description: "Bem-vindo(a) ao Florescer." }),
  senha: () => toast.success("Senha alterada com sucesso."),
};

export function UrlToasts() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    const hits = Object.keys(MESSAGES).filter((k) => sp.has(k));
    if (!hits.length) return;
    hits.forEach((k) => MESSAGES[k]());
    const rest = new URLSearchParams(sp);
    hits.forEach((k) => rest.delete(k));
    router.replace(rest.size ? `${path}?${rest}` : path, { scroll: false });
  }, [sp, router, path]);
  return null;
}
