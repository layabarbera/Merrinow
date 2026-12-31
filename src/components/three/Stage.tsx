"use client";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { NeutralToneMapping, PCFShadowMap } from "three";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const query = "(prefers-reduced-motion: reduce)";
export const useReducedMotion = () => useSyncExternalStore(
  (cb) => { const m = matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
  () => matchMedia(query).matches, () => false);

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Shaders are prepared off the main thread, and the first frame waits for them, so arriving at a stage never freezes the scroll. */
function Warm({ done }: { done: () => void }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  useEffect(() => { let on = true; const go = () => { if (on) done(); }; gl.compileAsync(scene, camera).then(go, go); return () => { on = false; }; }, [gl, scene, camera, done]);
  return null;
}

type Props = { children: ReactNode; label: string; camera?: [number, number, number]; fov?: number; lightsOff?: boolean; className?: string; fallback?: ReactNode; poster?: string; /** Food lighting with real shadows. "photo" is for the scripts. */ studio?: "live" | "photo" | "jewel"; /** "jewel": a dark room with bright strips, which is what makes metal and gems look real. */ /** Stop drawing: nothing is moving. */ still?: boolean; /** Where the main light stands. */ sun?: [number, number, number] };

/** One WebGL canvas with studio lighting built locally. Starts when first scrolled near, stops while off screen,
 *  and lowers its resolution by itself on devices that cannot hold the frame rate. */
export default function Stage({ children, label, camera = [0, 3, 8], fov = 35, lightsOff = false, className = "", fallback = null, poster, studio, still = false, sun = [-4.5, 9, 4] }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false), [begun, setBegun] = useState(false), [ready, setReady] = useState(false), [dpr, setDpr] = useState(1.5);
  const start = useCallback(() => setReady(true), []);
  useEffect(() => {
    // Set up a little early, but only animate what is really on screen, so two stages rarely run at once.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) setBegun(true); }, { rootMargin: "400px" }), seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (box.current) { near.observe(box.current); seen.observe(box.current); }
    return () => { near.disconnect(); seen.disconnect(); };
  }, []);
  return (
    <div ref={box} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={!label || undefined} className={`relative ${className}`} style={{ touchAction: "pan-y" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative placeholder until the first 3D frame */}
      {poster && !ready && <img src={poster} alt="" className="absolute inset-0 m-auto h-[88%] object-contain" />}
      <Boundary fallback={fallback}>
        {begun && <Canvas shadows={studio ? { type: PCFShadowMap } : false} dpr={Math.min(studio === "photo" ? 3 : dpr, typeof devicePixelRatio === "number" ? Math.max(1, devicePixelRatio) : 1)} frameloop={visible && ready ? (still ? "demand" : "always") : "never"} camera={{ position: camera, fov }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
          style={{ touchAction: "pan-y" }} fallback={fallback}>
          <ambientLight intensity={lightsOff ? 0.12 : studio ? 0.08 : 0.22} color={lightsOff ? "#ff8fc0" : "#ffe6ee"} />
          <hemisphereLight args={["#fff6ee", "#ff9fc8", lightsOff ? 0.05 : studio ? 0.3 : 1]} />
          <directionalLight position={sun} color="#fff1e0" intensity={lightsOff ? 0.15 : studio ? 3 : 2.1} castShadow={!!studio} shadow-mapSize={studio === "photo" ? [4096, 4096] : [1024, 1024]} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.02}>
            <orthographicCamera attach="shadow-camera" args={[-6.5, 6.5, 6.5, -6.5, 1, 24]} />
          </directionalLight>
          <Environment resolution={256} frames={1} environmentIntensity={lightsOff ? 0.16 : studio === "jewel" ? 1 : studio ? 0.55 : 0.8}>
            {/* The pink room itself bounces light, which seats the model in the page. */}
            {!lightsOff && <color attach="background" args={[studio === "jewel" ? "#a0968a" : studio ? "#dcb9b4" : "#f7a9cc"]} />}
            {studio === "jewel" && <><Lightformer form="rect" intensity={7} color="#fff4e6" position={[-5, 2.5, 3]} scale={[1.4, 8, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={5} color="#ffffff" position={[4.5, 1, 5]} scale={[0.9, 7, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={4} color="#ffd9c0" position={[0, -1.5, 7]} scale={[8, 0.7, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={2.2} color="#cfd8ff" position={[0, 3.5, 7]} scale={[7, 1.6, 1]} target={[0, 0, 0]} /></>}
            <Lightformer form="rect" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
            <Lightformer form="circle" intensity={2.4} color="#ffe6f3" position={[-6, 3, 4]} scale={4} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.8} color="#fff2c2" position={[6, 2, -2]} scale={[2, 7, 1]} target={[0, 0, 0]} />
          </Environment>
          {studio !== "photo" && <PerformanceMonitor flipflops={3} onIncline={() => setDpr((d) => Math.min(2, d + 0.25))} onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} onFallback={() => setDpr(1)} />}
          <Warm done={start} />
          {children}
        </Canvas>}
      </Boundary>
    </div>
  );
}
