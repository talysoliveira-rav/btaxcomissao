"use client";
import { Player } from "@remotion/player";
import { DEMO, FlorescerDemo } from "@/remotion/florescer-demo";

/** Demonstração em loop no checkout (sem controles, sem som). */
export default function CheckoutVideo() {
  return (
    <Player
      component={FlorescerDemo}
      durationInFrames={DEMO.durationInFrames}
      fps={DEMO.fps}
      compositionWidth={DEMO.width}
      compositionHeight={DEMO.height}
      autoPlay
      loop
      numberOfSharedAudioTags={0}
      controls={false}
      clickToPlay={false}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
