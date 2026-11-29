/**
 * Vídeo demonstrativo do Florescer, feito com Remotion (renderizado ao vivo no navegador pelo <Player>).
 * 4 cenas de ~3,5 s: pedido na vitrine → quadro de produção → baixa no estoque → vendas crescendo.
 * Tudo é desenhado com React/SVG; nenhuma mídia externa.
 */
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const DEMO = { width: 1200, height: 720, fps: 30, durationInFrames: 450 };

const C = {
  bg: "#fbf7f9",
  ink: "#1c1917",
  mute: "#78716c",
  line: "#e7e5e4",
  pink: "#db2777",
  pinkSoft: "#fce7ef",
  violet: "#a21caf",
  green: "#16a34a",
  wa: "#25D366",
  orange: "#ea580c",
  white: "#ffffff",
};
const GRAD = "linear-gradient(135deg, #f472b6 0%, #db2777 48%, #a21caf 100%)";
const FONT = "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif";
const ease = Easing.bezier(0.22, 1, 0.36, 1);

/** Entrada/saída suave de cada cena (desfoque + escala). */
function Scene({ children, length }: { children: ReactNode; length: number }) {
  const f = useCurrentFrame();
  const inn = interpolate(f, [0, 14], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const out = interpolate(f, [length - 12, length], [1, 0], { extrapolateLeft: "clamp", easing: ease });
  const v = Math.min(inn, out);
  return (
    <AbsoluteFill style={{ opacity: v, transform: `scale(${0.97 + v * 0.03})`, filter: `blur(${(1 - v) * 8}px)` }}>
      {children}
    </AbsoluteFill>
  );
}

function Card({ style, children }: { style?: CSSProperties; children: ReactNode }) {
  return (
    <div style={{ background: C.white, borderRadius: 22, border: `1px solid ${C.line}`, boxShadow: "0 24px 60px -30px rgba(157,23,77,.35)", ...style }}>
      {children}
    </div>
  );
}

function Caption({ step, title, text }: { step: string; title: string; text: string }) {
  const f = useCurrentFrame();
  const y = interpolate(f, [4, 22], [18, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const o = interpolate(f, [4, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 70, top: 92, width: 390, transform: `translateY(${y}px)`, opacity: o }}>
      <div style={{ display: "inline-block", padding: "6px 14px", borderRadius: 999, background: C.pinkSoft, color: C.pink, fontSize: 18, fontWeight: 600 }}>{step}</div>
      <div style={{ marginTop: 18, fontSize: 46, lineHeight: 1.08, fontWeight: 650, letterSpacing: -1.6, color: C.ink }}>{title}</div>
      <div style={{ marginTop: 16, fontSize: 22, lineHeight: 1.45, color: C.mute }}>{text}</div>
    </div>
  );
}

/* ---------------- Cena 1: pedido na vitrine ---------------- */
function SceneStore() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const products = [
    { n: "Buquê 12 rosas", p: "R$ 189,90", c: "linear-gradient(160deg,#fecdd3,#f472b6)" },
    { n: "Girassóis", p: "R$ 129,90", c: "linear-gradient(160deg,#fef3c7,#fbbf24)" },
    { n: "Orquídea", p: "R$ 149,90", c: "linear-gradient(160deg,#ede9fe,#a78bfa)" },
    { n: "Lírios", p: "R$ 119,90", c: "linear-gradient(160deg,#dcfce7,#4ade80)" },
  ];
  const phoneIn = spring({ frame: f, fps, config: { damping: 16, stiffness: 90 } });
  const tap = spring({ frame: f - 62, fps, config: { damping: 10, stiffness: 200 } });
  const bubble = spring({ frame: f - 74, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill>
      <Caption step="1 · Vitrine online" title="O cliente escolhe pela foto" text="E toca em “Pedir pelo WhatsApp”. A mensagem já vai com o produto e o preço." />
      <div style={{ position: "absolute", right: 300, top: 60, width: 330, height: 600, transform: `translateY(${(1 - phoneIn) * 80}px) rotate(${(1 - phoneIn) * -6}deg)`, opacity: phoneIn }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 46, background: "#111", padding: 10, boxShadow: "0 40px 80px -30px rgba(0,0,0,.45)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 38, overflow: "hidden", background: C.white, position: "relative" }}>
            <div style={{ height: 120, background: GRAD }} />
            <div style={{ padding: "14px 18px 0" }}>
              <div style={{ fontSize: 22, fontWeight: 650, color: C.ink }}>Flores do Verão</div>
              <div style={{ fontSize: 14, color: C.green, marginTop: 2 }}>● Aberto agora</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: 16 }}>
              {products.map((p, i) => {
                const s = spring({ frame: f - 10 - i * 6, fps, config: { damping: 14 } });
                const sel = i === 0 ? 1 + tap * 0.04 - Math.max(0, tap - 1) * 0.04 : 1;
                return (
                  <div key={p.n} style={{ transform: `scale(${s * sel})`, opacity: s }}>
                    <div style={{ height: 96, borderRadius: 16, background: p.c, outline: i === 0 && f > 62 ? `3px solid ${C.pink}` : "none" }} />
                    <div style={{ fontSize: 13, marginTop: 6, color: C.ink, fontWeight: 500 }}>{p.n}</div>
                    <div style={{ fontSize: 13, color: C.pink, fontWeight: 600 }}>{p.p}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ position: "absolute", left: 16, right: 16, bottom: 18, height: 50, borderRadius: 16, background: C.wa, color: C.white, display: "grid", placeItems: "center", fontSize: 17, fontWeight: 600, transform: `scale(${1 - tap * 0.05 + Math.max(0, tap - 0.9) * 0.05})` }}>
              Pedir pelo WhatsApp
            </div>
          </div>
        </div>
        {/* dedo tocando */}
        <div style={{ position: "absolute", left: 210, bottom: 30, width: 44, height: 44, borderRadius: 999, background: "rgba(255,255,255,.7)", border: "2px solid rgba(219,39,119,.5)", transform: `scale(${interpolate(f, [52, 62, 70], [0, 1, 0.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`, opacity: interpolate(f, [52, 58, 80, 88], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
      </div>
      {/* mensagem no WhatsApp */}
      <div style={{ position: "absolute", right: 60, top: 300, width: 300, transform: `translateX(${(1 - bubble) * 60}px) scale(${0.9 + bubble * 0.1})`, opacity: bubble }}>
        <div style={{ background: "#dcf8c6", borderRadius: "18px 18px 4px 18px", padding: "14px 16px", fontSize: 17, lineHeight: 1.4, color: C.ink, boxShadow: "0 18px 40px -20px rgba(0,0,0,.3)" }}>
          Olá! Quero o <b>Buquê 12 rosas</b> (R$ 189,90) para entregar amanhã 🌹
          <div style={{ textAlign: "right", fontSize: 12, color: C.mute, marginTop: 4 }}>14:32 ✓✓</div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* ---------------- Cena 2: quadro de produção ---------------- */
function SceneBoard() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cols = ["Novo", "Em produção", "Pronto", "Entregue"];
  const drop = spring({ frame: f - 14, fps, config: { damping: 15 } });
  const move = interpolate(f, [58, 84], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const toast = spring({ frame: f - 22, fps, config: { damping: 14 } });
  const colW = 132;
  return (
    <AbsoluteFill>
      <Caption step="2 · Produção" title="O pedido entra no quadro" text="Cartão, destinatário e horário no mesmo lugar. A equipe arrasta conforme monta." />
      <Card style={{ position: "absolute", right: 60, top: 120, width: 610, height: 470, padding: 20 }}>
        <div style={{ display: "flex", gap: 12 }}>
          {cols.map((c, i) => (
            <div key={c} style={{ width: colW, height: 420, borderRadius: 16, background: "#faf7f8", border: `1px dashed ${C.line}`, padding: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: C.mute, marginBottom: 10 }}>{c}</div>
              {i === 2 && <Ghost label="#126 · Orquídea" />}
              {i === 3 && <Ghost label="#125 · Lírios" />}
              {i === 1 && <Ghost label="#127 · Girassóis" />}
            </div>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            top: 64 + (1 - drop) * -80 + move * 58,
            left: 30 + move * (colW + 12),
            width: colW - 20,
            padding: 12,
            borderRadius: 14,
            background: C.white,
            border: `2px solid ${C.pink}`,
            boxShadow: `0 ${10 + move * 20}px 30px -14px rgba(219,39,119,.5)`,
            opacity: drop,
            transform: `rotate(${Math.sin(move * Math.PI) * 4}deg)`,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 650, color: C.ink }}>#128 · Buquê 12 rosas</div>
          <div style={{ fontSize: 12, color: C.mute, marginTop: 4 }}>Amanhã · tarde</div>
          <div style={{ fontSize: 12, color: C.pink, marginTop: 4 }}>“Feliz aniversário, mãe!”</div>
        </div>
      </Card>
      <div style={{ position: "absolute", right: 70, top: 610, opacity: toast, transform: `translateY(${(1 - toast) * 20}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: C.white, borderRadius: 16, padding: "10px 16px", boxShadow: "0 18px 40px -18px rgba(0,0,0,.3)", fontSize: 16, color: C.ink }}>
          <span style={{ width: 26, height: 26, borderRadius: 999, background: "#dcfce7", color: C.green, display: "grid", placeItems: "center", fontWeight: 700 }}>✓</span>
          Pedido #128 criado
        </div>
      </div>
    </AbsoluteFill>
  );
}
function Ghost({ label }: { label: string }) {
  return <div style={{ padding: 10, borderRadius: 12, background: C.white, border: `1px solid ${C.line}`, fontSize: 12, color: C.mute }}>{label}</div>;
}

/* ---------------- Cena 3: estoque ---------------- */
function SceneStock() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(f, [24, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const qty = Math.round(40 - 24 * t);
  const alert = spring({ frame: f - 72, fps, config: { damping: 13 } });
  const rows = [
    { n: "Rosa vermelha", from: 40, to: 16, unit: "hastes", color: C.pink },
    { n: "Papel kraft", from: 10, to: 8, unit: "m", color: "#a8a29e" },
    { n: "Fita de cetim", from: 30, to: 28, unit: "m", color: "#c4b5fd" },
  ];
  return (
    <AbsoluteFill>
      <Caption step="3 · Estoque" title="A baixa é automática" text="A ficha técnica de cada arranjo desconta as flores usadas, lote por lote." />
      <Card style={{ position: "absolute", right: 70, top: 140, width: 640, padding: 28 }}>
        <div style={{ fontSize: 18, fontWeight: 650, color: C.ink }}>Buquê 12 rosas × 2</div>
        <div style={{ fontSize: 14, color: C.mute, marginTop: 4 }}>Consumo do pedido #128</div>
        <div style={{ marginTop: 22, display: "grid", gap: 18 }}>
          {rows.map((r, i) => {
            const v = r.from - (r.from - r.to) * t;
            return (
              <div key={r.n}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, color: C.ink }}>
                  <span>{r.n}</span>
                  <b style={{ fontVariantNumeric: "tabular-nums" }}>{i === 0 ? qty : Math.round(v)} {r.unit}</b>
                </div>
                <div style={{ height: 10, borderRadius: 99, background: "#f5f5f4", marginTop: 8, overflow: "hidden" }}>
                  <div style={{ width: `${(v / r.from) * 100}%`, height: "100%", borderRadius: 99, background: r.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <div style={{ position: "absolute", right: 70, top: 500, width: 640, opacity: alert, transform: `translateY(${(1 - alert) * 24}px)` }}>
        <div style={{ borderRadius: 18, padding: "16px 20px", background: "#fff7ed", border: "1px solid #fed7aa", color: "#9a3412", fontSize: 17 }}>
          ⏳ <b>Girassol vence amanhã</b> · use em “Buquê alegria” ou coloque em oferta do dia
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* ---------------- Cena 4: vendas + logo ---------------- */
function SceneSales() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pts = [20, 34, 28, 46, 40, 58, 52, 70, 64, 82, 76, 94];
  const W = 560, H = 230;
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${(i / (pts.length - 1)) * W},${H - (p / 100) * H}`).join(" ");
  const draw = interpolate(f, [10, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const money = Math.round(interpolate(f, [10, 70], [0, 18640], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }));
  const logo = spring({ frame: f - 92, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - logo }}>
        <Caption step="4 · Resultados" title="Menos perda, mais venda" text="Relatórios mostram o que vende, por qual canal e quanto foi para o lixo." />
        <Card style={{ position: "absolute", right: 70, top: 150, width: 640, padding: 28 }}>
          <div style={{ fontSize: 15, color: C.mute }}>Vendas do mês</div>
          <div style={{ fontSize: 44, fontWeight: 650, letterSpacing: -1, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
            R$ {money.toLocaleString("pt-BR")}
          </div>
          <svg width={W} height={H + 10} style={{ marginTop: 14, overflow: "visible" }}>
            <defs>
              <linearGradient id="demo-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={C.pink} stopOpacity="0.25" />
                <stop offset="100%" stopColor={C.pink} stopOpacity="0" />
              </linearGradient>
              <clipPath id="demo-clip"><rect x="0" y="-10" width={W * draw} height={H + 20} /></clipPath>
            </defs>
            <g clipPath="url(#demo-clip)">
              <path d={`${path} L${W},${H} L0,${H} Z`} fill="url(#demo-fill)" />
              <path d={path} fill="none" stroke={C.pink} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          </svg>
        </Card>
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: logo, transform: `scale(${0.9 + logo * 0.1})` }}>
        <div style={{ width: 96, height: 96, borderRadius: 28, background: GRAD, display: "grid", placeItems: "center", boxShadow: "0 24px 50px -20px rgba(219,39,119,.6)" }}>
          <svg viewBox="0 0 64 64" width="60" height="60" fill="none" stroke="#fff" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M30 5.5c-4 3.8-5.4 8.8-4 13.8M30 5.5c4 3.8 5.4 8.8 4 13.8" />
            <path d="M16 11.5c5.6 1.4 9.8 5.4 12 11.4M16 11.5c-1 9.6 3 16.8 14 19.9" />
            <path d="M44 11.5c-5.6 1.4-9.8 5.4-12 11.4M44 11.5c1 9.6-3 16.8-14 19.9" />
            <path d="M30 31.4V61" />
          </svg>
        </div>
        <div style={{ marginTop: 22, fontSize: 52, fontWeight: 650, letterSpacing: -1.5, color: C.ink }}>Florescer</div>
        <div style={{ marginTop: 8, fontSize: 22, color: C.mute }}>o sistema da sua floricultura</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/** Pétalas desenhadas pelo próprio Remotion (determinísticas por frame). */
function Petals() {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 9 }, (_, i) => {
        const speed = 0.6 + ((i * 37) % 10) / 20;
        const x = ((i * 137) % width) + Math.sin((f + i * 30) / 40) * 30;
        const y = ((f * speed + i * 97) % (height + 60)) - 30;
        const r = (f * (i % 2 ? 1 : -1) + i * 40) % 360;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 14, height: 18, borderRadius: "60% 60% 60% 0", background: i % 3 ? "#f9a8c9" : "#f0abfc", opacity: 0.35, transform: `rotate(${r}deg)` }} />
        );
      })}
    </AbsoluteFill>
  );
}

export function FlorescerDemo() {
  const S = 112;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(60% 70% at 20% 10%, #fde7f1 0%, transparent 60%), radial-gradient(50% 60% at 100% 100%, #f3e8ff 0%, transparent 60%), ${C.bg}`, fontFamily: FONT }}>
      <Petals />
      <Sequence durationInFrames={S}><Scene length={S}><SceneStore /></Scene></Sequence>
      <Sequence from={S} durationInFrames={S}><Scene length={S}><SceneBoard /></Scene></Sequence>
      <Sequence from={S * 2} durationInFrames={S}><Scene length={S}><SceneStock /></Scene></Sequence>
      <Sequence from={S * 3} durationInFrames={DEMO.durationInFrames - S * 3}><Scene length={DEMO.durationInFrames - S * 3}><SceneSales /></Scene></Sequence>
      <Progress />
    </AbsoluteFill>
  );
}

/** Barrinha de progresso das 4 etapas, embaixo. */
function Progress() {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 70, right: 70, bottom: 34, display: "flex", gap: 10 }}>
      {[0, 1, 2, 3].map((i) => {
        const seg = durationInFrames / 4;
        const p = interpolate(f, [i * seg, (i + 1) * seg], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 9, background: "rgba(219,39,119,.15)", overflow: "hidden" }}>
            <div style={{ width: `${p * 100}%`, height: "100%", background: GRAD }} />
          </div>
        );
      })}
    </div>
  );
}
