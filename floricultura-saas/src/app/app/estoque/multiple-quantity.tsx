"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import { Input } from "@/components/ui";
import { parseMoney } from "@/lib/validation";

const fmt = (n: number) => String(Math.round(n * 1000) / 1000).replace(".", ",");

/**
 * Quantidade de entrada que conhece o múltiplo de compra do insumo (ex.: tulipa em maços de 10).
 * Não bloqueia: se o número não fecha no múltiplo, sugere arredondar com um toque.
 */
export function MultipleQuantity({ name, multiple, unit }: { name: string; multiple: number; unit: string }) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLSpanElement>(null);
  // depois de salvar, o formulário é limpo: zera também este campo controlado
  useEffect(() => {
    const form = ref.current?.closest("form");
    const clear = () => setValue("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);
  const n = parseMoney(value);
  const m = multiple > 0 ? multiple : 1;
  const off = m > 1 && n !== null && n > 0 && Math.abs(n / m - Math.round(n / m)) > 1e-6;
  const down = Math.floor((n ?? 0) / m) * m;
  const up = Math.ceil((n ?? 0) / m) * m;

  return (
    <span ref={ref} className="block">
      <Input name={name} mask="decimal" required value={value} onChange={(e) => setValue(e.target.value)} />
      <AnimatePresence initial={false}>
        {off && (
          <motion.span
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="block overflow-hidden"
          >
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
              <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Comprado em múltiplos de {fmt(m)} {unit}. Arredondar para
              {down > 0 && (
                <button type="button" onClick={() => setValue(fmt(down))} className="rounded-md bg-white px-1.5 py-0.5 font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
                  {fmt(down)}
                </button>
              )}
              {down > 0 && "ou"}
              <button type="button" onClick={() => setValue(fmt(up))} className="rounded-md bg-white px-1.5 py-0.5 font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
                {fmt(up)}
              </button>
              ?
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
