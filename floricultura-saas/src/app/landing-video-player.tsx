"use client";
import { useEffect, type RefObject } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { DEMO, FlorescerDemo } from "@/remotion/florescer-demo";

/** Carregado sob demanda: Remotion + composição só chegam ao navegador quando o vídeo se aproxima da tela. */
export default function DemoPlayer({ playerRef, initialFrame, onReady }: { playerRef: RefObject<PlayerRef | null>; initialFrame: number; onReady: () => void }) {
  useEffect(() => onReady(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Player
      ref={playerRef}
      component={FlorescerDemo}
      durationInFrames={DEMO.durationInFrames}
      fps={DEMO.fps}
      compositionWidth={DEMO.width}
      compositionHeight={DEMO.height}
      loop
      initialFrame={initialFrame}
      numberOfSharedAudioTags={0}
      controls={false}
      clickToPlay={false}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
