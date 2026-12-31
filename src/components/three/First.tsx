/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, by design */
"use client";
/* Development only: "Be the first on your day", the 30 second reel, drawn one exact frame at a time by scripts/ad.mjs. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Ad, { body, Card, clamp, eye, expo, kids, Logo, type Look, PARTY, Phone, pose, round, Say, Shot, smooth, spring, Studio, useCards, useDrawn, useFilming } from "./Ad";
import { rand } from "./parts";

const AT = { chat: 0, year: 7, form: 11, land: 14.5, want: 20.5, end: 23, stop: 30 };
const mix = THREE.MathUtils.lerp, TAU = Math.PI * 2, dive = (x: number) => clamp(x) ** 3;
const STRIPS = Array.from({ length: 8 }, (_, i) => `strip${i}`), NAMES = [...PARTY, ...STRIPS, "note0", "note1", "phone-live", "tear14", "x-lamp-cake-lit", "x-cake-flame"];
type Kit = { c: Record<string, THREE.Texture> };
const HER = "#fff5fa", HIM = "#2536f0", INK = "#3d0319", SUN = "#ffdf4f", RED = "#d00530", D = "#fff5fa";
const say = (text: string, me: boolean, big = 104) => ({ w: Math.round(130 + text.length * big * 0.53), h: Math.round(big * 1.95), draw: (x: CanvasRenderingContext2D, w: number, h: number) => { round(x, w, h, h * 0.42, me ? HIM : HER); x.fillStyle = me ? "#ffffff" : INK; x.font = `700 ${big}px ${body()}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h / 2 + 5, w - 90); } });
const LINK = { w: 980, h: 800, draw: (x: CanvasRenderingContext2D, w: number, h: number) => { round(x, w, h, 80, HIM); x.fillStyle = "#17040f"; x.beginPath(); x.roundRect(30, 30, w - 60, 500, 58); x.fill(); const g = x.createRadialGradient(w / 2, 250, 0, w / 2, 250, 420); g.addColorStop(0, "rgba(255,150,60,.55)"); g.addColorStop(1, "rgba(255,110,40,0)"); x.fillStyle = g; x.beginPath(); x.roundRect(30, 30, w - 60, 500, 58); x.fill(); x.fillStyle = "#ffffff"; x.font = `700 78px ${body()}`; x.fillText("Kabir’s birthday page", 62, 638, w - 124); x.fillStyle = "#cdd3ff"; x.font = `600 56px ${body()}`; x.fillText("merrinow.etriq.online", 62, 726, w - 124); } };
const TALK = [LINK, say("wait what is this??", false), say("my birthday page 😌", true), say("a WHOLE page?!", false), say("first one on my day 🥇", true)];
const WHEN = [0.02, 0.4, 1.95, 3.45, 5.05], ROW = [1.62, 0.32, -0.42, -1.16, -1.9];
function Chat({ c }: Kit) {
  const t = useDrawn(TALK), g = useRef<THREE.Group>(null), cake = c["x-lamp-cake-lit"], img = cake.image as { width: number; height: number }, flame = c["x-cake-flame"].image as { width: number; height: number };
  useFrame(({ clock }) => { const T = clock.elapsedTime, go = dive((T - 6.55) / 0.45); g.current!.rotation.y = mix(0.16, -0.14, smooth(0, 7, T)); kids(g, (m, i) => { const me = i === 0 || TALK[i] === TALK[2] || i === 4, q = T - WHEN[i] + (i ? 0 : 0.5), k = spring(q, 7, 9), nudge = WHEN.reduce((s, w, j) => s + (j > i && T > w ? Math.exp(-(T - w) * 6) * Math.sin((T - w) * 16) * 0.05 : 0), 0), w = TALK[i].w / 440, side = me ? 1 : -1;
    pose(m, { x: side * (1.62 - w / 2) + (1 - k) * side * 2.4 + go * side * 5, y: ROW[i] + nudge + (1 - k) * -1.4, z: (1 - k) * 2 + (i === 3 ? spring(T - 3.5, 4, 14) * 0.25 : 0), ry: (1 - k) * side * -1.2 + go * side, rz: (1 - k) * side * 0.4 + side * -0.012 + (i === 3 ? Math.sin(T * 30) * 0.025 * Math.exp(-Math.max(0, T - 3.5) * 2) : 0), s: q > 0 ? clamp(k + 0.2) : 0 }); }); });
  return <group ref={g}>{t.map((x, i) => <group key={i}><Card t={x} w={TALK[i].w / 440} gloss={0.35} thick={0.08} />{i === 0 && <><mesh position={[0, 0.29, 0.02]} scale={[1.12 * (img.width / img.height), 1.12, 1]} renderOrder={3}><planeGeometry /><meshBasicMaterial map={cake} transparent depthWrite={false} /></mesh><mesh position={[0, 0.72, 0.03]} scale={[0.26 * (flame.width / flame.height), 0.26, 1]} renderOrder={4}><planeGeometry /><meshBasicMaterial map={c["x-cake-flame"]} transparent depthWrite={false} /></mesh></>}</group>)}</group>;
}
/** 365 tiles, one for each day. A wave of light runs over them, and one stays lit and comes out to you. */
function Year({ c }: Kit) {
  const m = useRef<THREE.InstancedMesh>(null), g = useRef<THREE.Group>(null), hero = useRef<THREE.Group>(null), COLS = 15, N = 365, MINE = 11 * COLS + 7, kit = useMemo(() => ({ o: new THREE.Object3D(), k: new THREE.Color(), hues: ["#ff5c4d", "#ff97cb", "#54c7ff", "#4fe0a8", "#ff9a3d", "#ffdf4f"].map((x) => new THREE.Color(x)), dark: new THREE.Color("#4a1230") }), []);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.year, { o, k, hues, dark } = kit, pick = spring(t - 2.35, 5, 6), go = dive((t - 3.6) / 0.4);
    g.current!.rotation.set(mix(-0.95, -0.35, smooth(0, 2.6, t)), mix(0.35, -0.12, smooth(0, 4, t)), mix(0.25, 0, smooth(0, 2.4, t))); g.current!.position.set(0, -0.5, mix(1.5, -1.6, smooth(0, 2.2, t)) - go * 3);
    for (let i = 0; i < N; i++) { const x = i % COLS, y = Math.floor(i / COLS), far = Math.hypot(x - 7, y - 11), q = t - 0.1 - far * 0.035, wave = Math.exp(-(((t - 0.7 - y * 0.055 - x * 0.02) / 0.2) ** 2)), s = i === MINE && pick > 0.02 ? 0 : clamp(spring(q, 7, 8)); o.position.set((x - 7) * 0.33, (12 - y) * 0.33, wave * 0.5); o.rotation.set((1 - clamp(s)) * 2, 0, 0); o.scale.setScalar(Math.max(0.001, s)); o.updateMatrix(); m.current!.setMatrixAt(i, o.matrix); k.copy(dark).lerp(hues[Math.floor(rand(i, 3) * 6)], clamp(wave * 1.2 + smooth(0.9, 1.6, t - y * 0.03) * 0.8) * (1 - 0.75 * smooth(2.1, 2.7, t))); if (i === MINE) k.set("#ffdf4f"); m.current!.setColorAt(i, k); }
    m.current!.instanceMatrix.needsUpdate = true; m.current!.instanceColor!.needsUpdate = true;
    pose(hero.current!, { x: 0, y: mix(-0.3, -0.75, clamp(pick)) - go * 6, z: mix(-1.4, 1.2, pick), ry: (1 - clamp(pick)) * -TAU + Math.sin(t * 1.4) * 0.14, rx: -0.06, s: t > 2.35 ? mix(0.14, 1, pick) : 0 }); });
  return <><group ref={g}><instancedMesh ref={m} args={[undefined, undefined, N]} frustumCulled={false} castShadow receiveShadow><boxGeometry args={[0.28, 0.28, 0.07]} /><meshPhysicalMaterial roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.2} /></instancedMesh></group><group ref={hero}><Card t={c.tear14} w={2.05} thick={0.1} /></group></>;
}
/** The whole sign-up, as it feels: a name, a day, one press. */
function Form() {
  const g = useRef<THREE.Group>(null), hand = useRef<THREE.Group>(null), bits = useRef<THREE.InstancedMesh>(null), had = useRef(""), o = useMemo(() => new THREE.Object3D(), []), HIT = 2.45;
  const kit = useMemo(() => { const e = document.createElement("canvas"); e.width = 1000; e.height = 1120; const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return { e, t }; }, []);
  const colors = useMemo(() => { const a = new Float32Array(130 * 3), k = new THREE.Color(); for (let i = 0; i < 130; i++) k.set(["#ffdf4f", "#ff97cb", "#54c7ff", "#4fe0a8", "#ffffff", "#d00530"][i % 6]).toArray(a, i * 3); return a; }, []);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.form, n = Math.floor(clamp((t - 0.45) / 0.45) * 3), spin = clamp((t - 1.15) / 0.75), day = Math.round(mix(1, 14, 1 - (1 - spin) ** 3)), mon = ["Jan", "Feb", "Mar", "Apr", "May"][Math.round((1 - (1 - spin) ** 2) * 4)], done = t > HIT, key = [n, day, mon, done, t > 1.1].join();
    if (key !== had.current) { had.current = key; const x = kit.e.getContext("2d")!; x.clearRect(0, 0, 1000, 1120); round(x, 1000, 1120, 90, "#fff5fa"); x.fillStyle = INK; x.font = `700 58px ${body()}`; x.fillText("Your name", 90, 150); x.fillText("Your birthday", 90, 480); const box = (y: number, w: number, at = 90, hot = false) => { x.fillStyle = hot ? "#ffe98a" : "#fbdcea"; x.beginPath(); x.roundRect(at, y, w, 170, 40); x.fill(); x.fillStyle = INK; }; x.font = "110px Reel"; box(190, 820, 90, t < 1.1); x.fillText("Mia".slice(0, n), 135, 315); if (n < 3) x.fillRect(135 + x.measureText("Mia".slice(0, n)).width + 8, 220, 8, 110); box(520, 390, 90, t > 1.1 && !done); box(520, 390, 520, t > 1.1 && !done); if (t > 1.1) { x.fillText(String(day), 135, 645); x.fillText(mon, 565, 645); } x.fillStyle = done ? "#12825a" : RED; x.beginPath(); x.roundRect(90, 800, 820, 210, 105); x.fill(); x.fillStyle = "#fff"; x.font = "92px Reel"; x.textAlign = "center"; x.fillText(done ? "You’re in!" : "Add my birthday", 500, 938); x.textAlign = "left"; kit.t.needsUpdate = true; }
    const k = spring(t - 0.02, 6, 6.5), press = Math.exp(-(((t - HIT) / 0.09) ** 2)), go = dive((t - 3.1) / 0.4); pose(g.current!, { y: -0.72 + (1 - k) * -6 - go * 7, z: 0.4 - press * 0.35, rx: -0.08 + press * 0.1, ry: mix(0.5, -0.16, expo(t / 1.6)) + Math.sin(t * 1.3) * 0.04, rz: 0.02 });
    const near = smooth(1.75, 2.35, t), off = smooth(2.65, 3.1, t); pose(hand.current!, { x: mix(2.6, 0.55, near) + off * 3, y: mix(-3.4, -1.36, near) - off * 2, z: 0.55 - press * 0.42, rz: 0.35, s: t > 1.7 && t < 3.1 ? 1 : 0 });
    for (let i = 0; i < 130; i++) { const q = t - HIT, a = rand(i, 1) * TAU, v = 1.6 + rand(i, 2) * 3.4; o.position.set(Math.cos(a) * v * expo(q / 1.5), -1.4 + (1.6 + rand(i, 3) * 4.6) * expo(q / 1.2) - 2.6 * q * q, 0.8 + Math.sin(a) * 1.5 * expo(q)); o.rotation.set(q * 9 * rand(i, 4), q * 7, i); o.scale.setScalar(q > 0 ? 1 : 0.0001); o.updateMatrix(); bits.current!.setMatrixAt(i, o.matrix); } bits.current!.instanceMatrix.needsUpdate = true; });
  return <><group ref={g}><Card t={kit.t} w={2.75} gloss={0.3} thick={0.07} /></group><group ref={hand}><mesh rotation-x={0.9} castShadow><capsuleGeometry args={[0.16, 0.9, 12, 28]} /><meshPhysicalMaterial color="#ffdf4f" roughness={0.3} clearcoat={1} /></mesh></group><instancedMesh ref={bits} args={[undefined, undefined, 130]} frustumCulled={false}><boxGeometry args={[0.1, 0.16, 0.012]}><instancedBufferAttribute attach="attributes-tint" args={[colors, 3]} /></boxGeometry><meshStandardMaterial roughness={0.4} side={THREE.DoubleSide} onBeforeCompile={(s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 tint; varying vec3 vTint;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTint = tint;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTint;").replace("#include <color_fragment>", "diffuseColor.rgb *= vTint;"); }} /></instancedMesh></>;
}
const SHOUT = [say("Happy birthday, legend!", false, 96), say("you’re so old 💀", true, 96)];
function Land({ c }: Kit) {
  const phone = useRef<THREE.Group>(null), g = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), t2 = useDrawn(SHOUT), list = ["strip4", "note1", "strip1", "strip3", "note0", "strip2", "strip6", "strip0"];
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.land, k = spring(t - 0.02, 5, 5.5), go = dive((t - 5.6) / 0.4), calm = smooth(3.2, 3.8, t); pose(phone.current!, { y: -0.7 + (1 - k) * -7 - go * 7, rx: -0.07, ry: mix(-2.6, 0.3, expo(t / 1.5)) - 0.1 * t });
    kids(g, (m, i) => { const q = t - 0.6 - i * 0.3, s = spring(q, 5, 5.5), a = (i / list.length) * TAU * 1.6 + t * 0.38; pose(m, { x: mix(Math.cos(a) * 6, Math.cos(a) * 1.32, s), y: mix(5, -2.6 + i * 0.44, s) - go * 7, z: mix(5, Math.sin(a) * 1.75 + 0.1, s) - calm * 0.9, ry: Math.cos(a) * 0.35 + (1 - s) * 3, rz: (rand(i, 5) - 0.5) * 0.28 + (1 - s) * 2, s: q > 0 ? clamp(s) : 0 }); });
    kids(b, (m, i) => { const q = t - [3.6, 4.95][i], s = spring(q, 7, 9), side = i ? 1 : -1; pose(m, { x: side * 0.32, y: [-0.35, -1.2][i] - go * 7, z: 2 + (1 - s) * 2, ry: side * -0.1 + (1 - s) * side, rz: side * 0.05, s: q > 0 ? clamp(s) * 0.92 : 0 }); }); });
  return <><group ref={phone}><Phone t={c["phone-live"]} w={1.95} /></group><group ref={g}>{list.map((n) => <group key={n}><Card t={c[n]} w={1.08} gloss={0.15} thick={0.015} /></group>)}</group><group ref={b}>{t2.map((x, i) => <group key={i}><Card t={x} w={SHOUT[i].w / 470} gloss={0.35} thick={0.08} /></group>)}</group></>;
}
const NEED = [{ w: 1240, h: 560, draw: (x: CanvasRenderingContext2D, w: number, h: number) => { round(x, w, h, 150, HER); x.fillStyle = INK; x.textAlign = "center"; x.font = "170px Reel"; x.fillText("ok I need one", w / 2, 250, w - 120); x.fillStyle = RED; x.fillText("RIGHT NOW", w / 2, 450, w - 120); } }];
function Want({ c }: Kit) {
  const g = useRef<THREE.Group>(null), ring = useRef<THREE.Group>(null), t = useDrawn(NEED)[0];
  useFrame(({ clock }) => { const q = clock.elapsedTime - AT.want, k = spring(q - 0.02, 6, 9), hit = Math.exp(-(((q - 1.55) / 0.1) ** 2)), go = dive((q - 2.15) / 0.35); pose(g.current!, { y: 0.05, z: 1.4 + (1 - k) * -9 + go * 11, rz: -0.05 + Math.sin(q * 34) * 0.03 * Math.exp(-Math.max(0, q - 1.5) * 4) * (q > 1.5 ? 1 : 0), ry: (1 - k) * 2 + Math.sin(q * 2) * 0.08, s: 0.95 + hit * 0.14 });
    kids(ring, (m, i) => { const a = (i / 12) * TAU + q * 0.55, s = expo((q - i * 0.02) / 0.6); pose(m, { x: Math.cos(a) * 1.75 * s, y: Math.sin(a) * 3.1 * s, z: -1.8 + Math.sin(a * 2 + q) * 0.5 + go * 9, rz: Math.sin(a) * 0.25, ry: Math.cos(a) * -0.5, s }); }); });
  return <><group ref={ring}>{PARTY.map((n) => <group key={n}><Card t={c[n]} w={1.05} /></group>)}</group><group ref={g}><Card t={t} w={2.9} gloss={0.4} thick={0.14} /></group></>;
}
const FACE = [{ w: 512, h: 512, draw: (x: CanvasRenderingContext2D) => { x.fillStyle = "#ffcf3f"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "#c27a08"; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 205, 0, TAU); x.stroke(); x.textAlign = "center"; x.font = "300px Reel"; x.fillStyle = "#fff1b0"; x.fillText("1", 250, 352); x.fillStyle = "#a35c00"; x.fillText("1", 258, 360); } }];
/** First place: a heavy gold coin on a ribbon. */
function Medal() {
  const g = useRef<THREE.Group>(null), coin = useRef<THREE.Group>(null), face = useDrawn(FACE)[0], tail = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0.24, -1.15); s.lineTo(0, -0.95); s.lineTo(-0.24, -1.15); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); }, []);
  useFrame(({ clock }) => { const t = clock.elapsedTime - AT.end, k = spring(t - 0.02, 5, 6), up = smooth(2.2, 3, t); pose(g.current!, { y: mix(1.72, 1.82, up) + (1 - k) * 5, z: 0, rz: Math.sin(t * 1.6) * 0.05, s: mix(0.98, 0.84, up) }); coin.current!.rotation.y = mix(-TAU * 2, 0, expo(t / 2)) + Math.sin(t * 1.5) * 0.35; });
  return <group ref={g}><mesh geometry={tail} position={[-0.3, -0.55, -0.55]} rotation-z={-0.28} castShadow><meshStandardMaterial color={RED} roughness={0.6} side={THREE.DoubleSide} /></mesh><mesh geometry={tail} position={[0.3, -0.55, -0.6]} rotation-z={0.28} castShadow><meshStandardMaterial color="#2536f0" roughness={0.6} side={THREE.DoubleSide} /></mesh><group ref={coin}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.92, 0.92, 0.14, 96]} /><meshStandardMaterial color="#ffc23a" emissive="#e08a00" emissiveIntensity={0.4} metalness={0.75} roughness={0.2} /></mesh><mesh><torusGeometry args={[0.92, 0.085, 24, 96]} /><meshStandardMaterial color="#ffd257" emissive="#f0a010" emissiveIntensity={0.45} metalness={0.75} roughness={0.14} /></mesh>{[0, Math.PI].map((r) => <group key={r} rotation-y={r}><mesh position-z={0.073}><circleGeometry args={[0.86, 80]} /><meshPhysicalMaterial map={face} emissiveMap={face} emissive="#ffffff" emissiveIntensity={0.5} metalness={0.25} roughness={0.28} clearcoat={1} /></mesh></group>)}</group></group>;
}
const LOOKS: [number, Look][] = [[0, { a: "#ff9fd0", b: "#e2468f", shade: 0.3 }], [AT.year, { a: "#6b0d3a", b: "#1a020f", shade: 0.4 }], [AT.form, { a: "#ffe36b", b: "#ffb52e", shade: 0.28 }], [AT.land, { a: "#4a5bff", b: "#1420b8", shade: 0.4 }], [AT.want, { a: "#ff5a6e", b: "#b00228", shade: 0.36 }], [AT.end, { a: "#8a0f42", b: "#22020f", shade: 0.34 }]];
const camera = (t: number) => {
  let open = 0.05; eye.set(0, 0, 12);
  if (t < AT.year) eye.set(mix(-0.5, 0.5, smooth(0, 7, t)), 0.1, mix(11.2, 12, smooth(0, 1.2, t)));
  else if (t < AT.form) { eye.set(mix(0.7, 0, smooth(7, 9.5, t)), mix(-0.8, 0, smooth(7, 9, t)), 12); open = 0.07; }
  else if (t < AT.land) eye.set(Math.sin(t) * 0.3, 0.1, 12);
  else if (t < AT.want) { eye.set(Math.sin(t * 0.6) * 0.6, 0.1, 12.2); open = 0.08; }
  else if (t < AT.end) { eye.set(0, 0, mix(12.4, 11.4, (t - AT.want) / 2.5)); open = 0.08; }
  else eye.set(Math.sin(t * 0.5) * 0.35, 0, 12);
  return open;
};
const HUD = <>
  <Say text="365 days" from={7.5} to={9.2} y={1.75} size={0.62} color={D} /><Say text="One is yours" from={9.4} to={10.7} y={1.75} size={0.5} color={SUN} />
  <Say text="Type your name" from={11.25} to={12.1} y={1.72} size={0.4} color={INK} /><Say text="Pick your day" from={12.25} to={13.2} y={1.72} size={0.42} color={INK} /><Say text="Done!" from={13.4} to={14.25} y={1.72} size={0.66} color={RED} />
  <Say text="On your birthday" from={14.9} to={16.2} y={1.98} size={0.38} color={D} /><Say text="your page fills up" from={16.35} to={18.3} y={1.98} size={0.4} color={SUN} /><Say text="Free. No app." from={18.5} to={20.1} y={1.98} size={0.4} color={D} />
  <Say text="Be the first" from={23.35} to={31} y={0.24} size={0.6} color={SUN} /><Say text="on your day" from={24.0} to={25.4} y={-0.28} size={0.44} color={D} />
  <Say text="Add your birthday now" from={25.6} to={31} y={-0.22} size={0.34} color={D} /><Say text="merrinow.etriq.online" from={26.3} to={31} y={-0.82} size={0.225} color={INK} font="body" pill={SUN} /><Logo from={27.6} to={31} y={-1.62} size={0.46} /><Say text="It’s free" from={26.9} to={31} y={-2.08} size={0.2} color={D} font="body" />
</>;
function Scenes() {
  const c = useCards(NAMES); useFilming();
  return <>
    <Shot from={0} to={AT.year} late={0.05}><Chat c={c} /></Shot><Shot from={AT.year} to={AT.form} late={0.05}><Year c={c} /></Shot><Shot from={AT.form} to={AT.land} late={0.05}><Form /></Shot><Shot from={AT.land} to={AT.want} late={0.05}><Land c={c} /></Shot><Shot from={AT.want} to={AT.end} late={0.05}><Want c={c} /></Shot><Shot from={AT.end} to={AT.stop}><Medal /></Shot>
    <Studio hud={HUD} looks={LOOKS} camera={camera} />
  </>;
}
export default function First() { return <Ad><Scenes /></Ad>; }
