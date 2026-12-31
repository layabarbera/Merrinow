"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Finish, Given } from "@/lib/types";
import { rand, Shadow, Spin } from "./parts";
import { ease, useOpened } from "./opened";

/* The collectibles. Every copy is drawn from what the sender chose: finish, engraving, number and the person's own date. */
export type Copy = Given & { serial: number | null };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[(Number(d.slice(5, 7)) || 1) - 1]}`, number = (n: number | null) => (n ? `No. ${String(n).padStart(3, "0")}` : "Numbered");
export const METAL: Partial<Record<Finish, string>> = { gold: "#ffc45c", silver: "#eef1f6", rose: "#f5ab8e" };
export const Metal = ({ finish, rough = 0.2 }: { finish: Finish | null; rough?: number }) => <meshStandardMaterial color={METAL[finish ?? "gold"] ?? METAL.gold} metalness={1} roughness={rough} envMapIntensity={1.5} />;
export const turned = (points: number[][], n = 80) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n), 120);
type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
export function useArt(w: number, h: number, draw: Draw, key: string) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` names everything the drawing depends on
  return useMemo(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [key]);
}
export const SERIF = "Georgia, 'Times New Roman', serif";
/** Shrinks a line until it fits. */
export const line = (x: CanvasRenderingContext2D, text: string, cx: number, y: number, size: number, width: number, font = SERIF, style = "") => { let s = size; do { x.font = `${style} ${s}px ${font}`; s -= 2; } while (x.measureText(text).width > width && s > 10); x.fillText(text, cx, y); };
/** Letters cut into metal: a dark cut with a bright lower lip. */
export const cut = (x: CanvasRenderingContext2D, put: () => void) => { x.textAlign = "center"; x.textBaseline = "middle"; x.save(); x.translate(0, 2.5); x.fillStyle = "rgba(255,250,235,.85)"; put(); x.restore(); x.fillStyle = "#3a1d08"; put(); };

/* ------------------------------------------------------------------ First Light: the first sunrise of 2027, in a glass globe */
const SKY = `varying vec3 vP; uniform float uDawn, uT; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){return n(p)*.55+n(p*2.1)*.28+n(p*4.3)*.17;}
void main(){ vec3 d=normalize(vP); float y=d.y; float sun=max(0.,dot(d,normalize(vec3(0.,mix(-.32,.24,uDawn),-1.))));
 vec3 night=mix(vec3(.10,.05,.24),vec3(.015,.015,.09),smoothstep(-.1,.8,y)); vec3 dawn=mix(vec3(1.,.50,.16),mix(vec3(.96,.27,.36),vec3(.16,.16,.55),smoothstep(.2,.85,y)),smoothstep(-.08,.36,y)); vec3 c=mix(night,dawn,smoothstep(.05,.85,uDawn)); c=mix(mix(vec3(.02,.02,.09),vec3(.13,.07,.24),uDawn),c,smoothstep(-.34,-.2,y));
 vec2 u=vec2(d.x/(.35+abs(y)),1./(.18+abs(y))); float cl=smoothstep(.48,.78,fbm(u*1.5+vec2(uT*.03,0.)))*smoothstep(.02,.2,y); c=mix(c,mix(vec3(.12,.08,.26),vec3(1.,.62,.42),uDawn)*(.75+.5*sun),cl*.72);
 float stars=step(.9965,h(floor(d.xy*95.)))*smoothstep(.15,.5,y)*(1.-uDawn); c+=stars*(.6+.4*sin(uT*3.+d.x*90.)); c+=vec3(1.,.62,.26)*pow(sun,14.)*uDawn*.75+vec3(1.,.85,.6)*pow(sun,90.)*uDawn; gl_FragColor=vec4(c,1.); }`;
const SEA = `varying vec3 vP; uniform float uDawn,uT; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP.xz; float w=n(vec2(p.x*7.,p.y*26.-uT*.9))*.6+n(vec2(p.x*15.+uT*.4,p.y*52.))*.4; float far=smoothstep(1.4,-1.5,p.y); vec3 c=mix(mix(vec3(.02,.02,.10),vec3(.07,.07,.30),uDawn),mix(vec3(.10,.05,.22),vec3(.95,.42,.26),uDawn),far*.85); float road=exp(-pow(p.x/(.16+.24*(1.-far)),2.)); c+=vec3(1.,.72,.36)*road*smoothstep(.42,.72,w)*uDawn*1.35; c+=.10*smoothstep(.68,.8,w)*mix(.3,1.,uDawn); gl_FragColor=vec4(c,1.); }`;
const PLACE = "varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const RIM = { v: "varying vec3 vN,vV; void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", f: "varying vec3 vN,vV; uniform float uDawn; void main(){float k=pow(1.-max(dot(vN,vV),0.),2.6);gl_FragColor=vec4(mix(vec3(.55,.6,1.),vec3(1.,.86,.74),uDawn)*k*.85,k);}" };
function ridge(z: number, top: number, seed: number) { const half = Math.sqrt(1.6 ** 2 - z * z), s = new THREE.Shape(); s.moveTo(-half, -0.42); for (let i = 0; i <= 60; i++) { const u = i / 60, x = -half + u * 2 * half, dip = 1 - 0.75 * Math.exp(-((x / 0.42) ** 2)), y = -0.4 + top * dip * Math.sin(Math.PI * u) ** 0.5 * (0.62 + 0.38 * Math.sin(u * 9 + seed) * Math.sin(u * 23 + seed * 2) + 0.1 * Math.sin(u * 61 + seed)); s.lineTo(x, y); } s.lineTo(half, -0.42); return new THREE.ShapeGeometry(s); }
export function Sunrise({ copy }: { copy: Copy }) {
  const uniforms = useMemo(() => ({ uDawn: { value: 0 }, uT: { value: 0 } }), []), sun = useRef<THREE.Mesh>(null), lamp = useRef<THREE.PointLight>(null), dust = useRef<THREE.Points>(null), hills = useRef<THREE.Group>(null), glass = useRef<THREE.Group>(null);
  const g = useMemo(() => ({ base: turned([[0, -1.02], [1.32, -1.02], [1.36, -0.96], [1.34, -0.86], [1.22, -0.8], [1.16, -0.5], [1.2, -0.36], [1.26, -0.3], [1.2, -0.22], [0.98, -0.16]]), ring: turned([[1.02, -0.2], [1.12, -0.18], [1.15, -0.1], [1.08, -0.02], [0.98, 0]]), hills: [ridge(-1.1, 0.62, 1), ridge(-0.75, 0.42, 4), ridge(-0.35, 0.27, 7)], motes: new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 70 }, (_, i) => { const a = rand(i, 1) * 6.28, r = 1.25 * Math.sqrt(rand(i, 2)); return [Math.cos(a) * r, rand(i, 3) * 1.7 - 0.4, Math.sin(a) * r * 0.8]; }).flat(), 3)) }), []);
  const plate = useArt(1024, 300, (x, w, h) => { x.fillStyle = METAL[copy.finish ?? "gold"] ?? "#ffc45c"; x.fillRect(0, 0, w, h); x.strokeStyle = "#3a1d08"; x.lineWidth = 3; x.strokeRect(16, 16, w - 32, h - 32); cut(x, () => { line(x, copy.engraving || "First Light", w / 2, 118, 104, w - 130, SERIF, "italic"); line(x, `1 January 2027     ${number(copy.serial)}`, w / 2, 222, 50, w - 130); }); }, `${copy.finish}|${copy.engraving}|${copy.serial}`);
  useOpened((t, dt) => {
    const k = ease((t - 0.5) / 4.2); glass.current?.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.uDawn) { u.uDawn.value = k; if (u.uT) u.uT.value = t; } }); if (sun.current) sun.current.position.y = -0.62 + k * 0.92; if (lamp.current) lamp.current.intensity = k * 7;
    hills.current?.children.forEach((m, i) => { ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(["#2a1840", "#1a0e30", "#0d0620"][i]).lerp(new THREE.Color(["#b3486a", "#71264f", "#3a1234"][i]), k * 0.8); });
    if (dust.current && dt) { const p = dust.current.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 1.35 ? -0.35 : p.getY(i) + dt * (0.04 + rand(i, 5) * 0.08)); p.needsUpdate = true; (dust.current.material as THREE.PointsMaterial).opacity = k * 0.9; }
  });
  return <group position-y={-0.55} scale={1.18}><Shadow r={2.5} y={-1.01} opacity={0.6} /><Spin auto={0}>
    <mesh geometry={g.base} castShadow receiveShadow><meshPhysicalMaterial color="#2b0d14" roughness={0.24} clearcoat={1} clearcoatRoughness={0.08} /></mesh>{[-0.94, -0.28].map((y, i) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[i ? 1.255 : 1.36, 0.026, 12, 120]} /><Metal finish={copy.finish} /></mesh>)}
    <mesh position={[0, -0.6, 0]} rotation-y={-0.52}><cylinderGeometry args={[1.215, 1.255, 0.34, 60, 1, true, 0, 1.04]} /><meshStandardMaterial map={plate} metalness={0.85} roughness={0.3} envMapIntensity={1.4} /></mesh><mesh geometry={g.ring} position-y={0.06} castShadow><Metal finish={copy.finish} /></mesh>
    <group ref={glass} position-y={1.18}>
      <mesh><sphereGeometry args={[1.58, 64, 48]} /><shaderMaterial vertexShader={PLACE} fragmentShader={SKY} uniforms={uniforms} side={THREE.BackSide} toneMapped={false} /></mesh>
      <mesh ref={sun} position={[0, -0.6, -1.25]}><sphereGeometry args={[0.24, 40, 30]} /><meshBasicMaterial color={[2.2, 1.5, 0.75]} toneMapped={false} /></mesh>
      <group ref={hills}>{g.hills.map((h, i) => <mesh key={i} geometry={h} position-z={[-1.1, -0.75, -0.35][i]}><meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} /></mesh>)}</group>
      <mesh position-y={-0.4} rotation-x={-Math.PI / 2}><circleGeometry args={[1.52, 90]} /><shaderMaterial vertexShader="varying vec3 vP; void main(){vP=vec3(position.x,0.,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}" fragmentShader={SEA} uniforms={uniforms} toneMapped={false} /></mesh>
      <points ref={dust} geometry={g.motes}><pointsMaterial size={0.028} color="#ffd98a" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} /></points><pointLight ref={lamp} position={[0, 0.3, 0.4]} color="#ff9a4a" intensity={0} distance={6} />
      <mesh><sphereGeometry args={[1.62, 72, 56]} /><meshPhysicalMaterial transparent opacity={0.13} color="#ffffff" roughness={0} metalness={0} clearcoat={1} clearcoatRoughness={0} envMapIntensity={3} specularIntensity={1} depthWrite={false} /></mesh>
      <mesh><sphereGeometry args={[1.625, 72, 56]} /><shaderMaterial vertexShader={RIM.v} fragmentShader={RIM.f} uniforms={uniforms} transparent blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
    </group></Spin></group>;
}

/* ------------------------------------------------------------------ The Midnight Watch */
export function Watch({ copy }: { copy: Copy }) {
  const lid = useRef<THREE.Group>(null), hour = useRef<THREE.Group>(null), minute = useRef<THREE.Group>(null), all = useRef<THREE.Group>(null);
  const g = useMemo(() => ({ body: turned([[0, -0.3], [1.1, -0.29], [1.42, -0.16], [1.56, 0], [1.52, 0.12], [1.44, 0.18], [1.36, 0.17], [1.33, 0.08]]), cover: turned([[0, 0.1], [0.9, 0.09], [1.36, 0.03], [1.5, -0.03], [1.5, -0.07], [1.42, -0.06]]) }), []);
  const dial = useArt(1024, 1024, (x, w) => {
    const c = w / 2, r = x.createRadialGradient(c, c * 0.8, 40, c, c, c); r.addColorStop(0, "#fffdf6"); r.addColorStop(1, "#efe2c6"); x.fillStyle = r; x.fillRect(0, 0, w, w); x.translate(c, c); x.textAlign = "center"; x.textBaseline = "middle";
    for (let i = 0; i < 60; i++) { x.save(); x.rotate((i / 60) * Math.PI * 2); x.fillStyle = "#2a1520"; x.fillRect(i % 5 ? -1.5 : -4, -478, i % 5 ? 3 : 8, i % 5 ? 20 : 32); x.restore(); }
    ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => { x.save(); x.rotate((i / 12) * Math.PI * 2); x.translate(0, -378); if (i > 3 && i < 9) x.rotate(Math.PI); x.fillStyle = i ? "#2a1520" : "#c00a2c"; x.font = `${i ? 92 : 112}px ${SERIF}`; x.fillText(n, 0, 0); x.restore(); });
    x.fillStyle = "#2a1520"; x.font = `italic 44px ${SERIF}`; x.fillText("Midnight", 0, 272); x.fillStyle = "#fff"; x.strokeStyle = "#a8701a"; x.lineWidth = 5; x.beginPath(); x.roundRect(-150, 128, 300, 84, 12); x.fill(); x.stroke(); x.fillStyle = "#2a1520"; line(x, day(copy.date), 0, 172, 54, 270);
  }, copy.date);
  const inner = useArt(1024, 1024, (x, w) => { x.fillStyle = METAL[copy.finish ?? "gold"] ?? "#ffc45c"; x.fillRect(0, 0, w, w); x.strokeStyle = "rgba(58,29,8,.55)"; x.lineWidth = 3; for (const r of [400, 412]) { x.beginPath(); x.arc(w / 2, w / 2, r, 0, 7); x.stroke(); } for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; x.beginPath(); x.arc(w / 2 + Math.cos(a) * 440, w / 2 + Math.sin(a) * 440, 16, 0, 7); x.stroke(); } cut(x, () => { line(x, copy.engraving || "Your day", w / 2, 430, 130, 640, SERIF, "italic"); line(x, `${day(copy.date)} 2027`, w / 2, 570, 66, 600); line(x, copy.serial ? `${number(copy.serial)} of 1,000` : "One of 1,000", w / 2, 670, 56, 560); }); }, `${copy.finish}|${copy.engraving}|${copy.serial}|${copy.date}`);
  useOpened((t, dt) => { lid.current!.rotation.y = -ease((t - 0.5) / 1.6) * 2.25; const k = ease((t - 1) / 3); minute.current!.rotation.z = (1 - k) * 15.7; hour.current!.rotation.z = (1 - k) * 1.31; if (dt) all.current!.rotation.z = Math.sin(t * 1.1) * 0.03 * Math.exp(-t * 0.1) + Math.sin(t * 0.7) * 0.012; });
  return <group position={[0.98, -0.45, 0]} rotation={[-0.12, 0.06, 0]} scale={0.86}><Spin auto={0}><group ref={all}>
    <group rotation-x={Math.PI / 2}><mesh geometry={g.body} castShadow receiveShadow><Metal finish={copy.finish} /></mesh></group>
    <mesh position-z={0.075}><circleGeometry args={[1.36, 100]} /><meshStandardMaterial map={dial} roughness={0.55} /></mesh>
    <group ref={hour} position-z={0.11}><mesh position-y={0.32} castShadow><boxGeometry args={[0.075, 0.78, 0.02]} /><meshStandardMaterial color="#1c2bd0" metalness={0.7} roughness={0.25} /></mesh></group><group ref={minute} position-z={0.14}><mesh position-y={0.5} castShadow><boxGeometry args={[0.045, 1.16, 0.02]} /><meshStandardMaterial color="#1c2bd0" metalness={0.7} roughness={0.25} /></mesh></group><mesh position-z={0.16}><sphereGeometry args={[0.07, 24, 16]} /><Metal finish={copy.finish} /></mesh>
    <mesh position-z={0.1} scale={[1, 1, 0.14]}><sphereGeometry args={[1.38, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial transparent opacity={0.1} roughness={0} clearcoat={1} envMapIntensity={2} depthWrite={false} /></mesh>
    <mesh position-y={1.68} castShadow><cylinderGeometry args={[0.13, 0.16, 0.26, 30]} /><Metal finish={copy.finish} /></mesh><mesh position-y={1.88} castShadow><cylinderGeometry args={[0.2, 0.2, 0.2, 18]} /><meshStandardMaterial color={METAL[copy.finish ?? "gold"]} metalness={1} roughness={0.25} flatShading /></mesh><mesh position-y={2.1} castShadow><torusGeometry args={[0.3, 0.045, 16, 60]} /><Metal finish={copy.finish} /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0.1 + i * 0.165, 2.42 + Math.sin(i * 0.36) * 0.16, -0.04 * i]} rotation={[i % 2 ? Math.PI / 2 : 0.2, 0.2, -0.75 + i * 0.1]} scale={[0.72, 1, 1]}><torusGeometry args={[0.12, 0.028, 12, 30]} /><Metal finish={copy.finish} /></mesh>)}
    <group ref={lid} position={[-1.52, 0, 0.13]}><group position={[1.52, 0, 0.05]}><group rotation-x={Math.PI / 2}><mesh geometry={g.cover} castShadow><meshStandardMaterial color={METAL[copy.finish ?? "gold"]} metalness={1} roughness={0.2} envMapIntensity={1.5} side={THREE.DoubleSide} /></mesh></group><mesh position-z={-0.055} rotation-y={Math.PI}><circleGeometry args={[1.44, 100]} /><meshStandardMaterial map={inner} metalness={0.8} roughness={0.32} envMapIntensity={1.3} /></mesh></group></group>
  </group></Spin></group>;
}

/* ------------------------------------------------------------------ Side You: a record */
const WAX: Partial<Record<Finish, string>> = { black: "#0d0a10", cherry: "#a80626", blue: "#1522b8", butter: "#e9b516" };
export function Vinyl({ copy }: { copy: Copy }) {
  const disc = useRef<THREE.Group>(null), slide = useRef<THREE.Group>(null), tint = WAX[copy.finish ?? "black"] ?? WAX.black!;
  const grooves = useArt(1024, 1024, (x, w) => { x.fillStyle = "#808080"; x.fillRect(0, 0, w, w); for (let r = 190; r < 500; r += 2) { const gap = [262, 338, 415].some((q) => Math.abs(r - q) < 4), v = gap ? 150 : 60 + ((r * 37) % 60) + (r % 4 ? 80 : 0); x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1.2; x.beginPath(); x.arc(w / 2, w / 2, r, 0, 7); x.stroke(); } }, "grooves");
  const sheen = useArt(512, 512, (x, w) => { const g = x.createConicGradient(0.5, w / 2, w / 2); [0, 0.08, 0.16, 0.5, 0.58, 0.66, 1].forEach((s, i) => g.addColorStop(s, i === 1 || i === 4 ? "rgba(255,240,225,.85)" : "rgba(255,240,225,0)")); x.fillStyle = g; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 6, 0, 7); x.arc(w / 2, w / 2, w * 0.19, 0, 7, true); x.fill(); }, "sheen");
  const words = copy.engraving || "Your song";
  const label = useArt(512, 512, (x, w) => { x.fillStyle = copy.finish === "butter" ? "#d00530" : "#ffcf2e"; x.fillRect(0, 0, w, w); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = copy.finish === "butter" ? "#fff5fa" : "#3d0319"; x.font = "700 40px 'Trebuchet MS', sans-serif"; x.fillText("SIDE YOU", w / 2, 110); line(x, words, w / 2, 178, 62, 330, SERIF, "italic"); line(x, day(copy.date), w / 2, 352, 36, 300); line(x, number(copy.serial), w / 2, 402, 34, 260); }, `${words}|${copy.finish}|${copy.serial}|${copy.date}`);
  const sleeve = useArt(1024, 1024, (x, w) => { x.fillStyle = "#d00530"; x.fillRect(0, 0, w, w); const c = ["#ff97cb", "#ffcf2e", "#2536f0", "#fff5fa"]; for (let i = 13; i > 0; i--) { x.fillStyle = c[i % 4]; x.beginPath(); x.arc(w * 0.68, w * 0.7, i * 52, 0, 7); x.fill(); } x.fillStyle = "#3d0319"; x.fillRect(0, 0, w, 250); x.fillStyle = "#fff5fa"; x.textBaseline = "middle"; x.textAlign = "left"; let s = 130; do { x.font = `700 ${s}px 'Trebuchet MS', sans-serif`; s -= 4; } while (x.measureText(words).width > w - 120 && s > 30); x.fillText(words, 60, 105); x.font = "600 44px 'Trebuchet MS', sans-serif"; x.fillText(`${day(copy.date)} 2027`, 64, 196); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},.05)`; x.fillRect(rand(i, 1) * w, rand(i, 2) * w, 2, 2); } }, `${words}|${copy.date}`);
  useOpened((t, dt) => { slide.current!.position.x = -0.2 + ease((t - 0.6) / 1.6) * 2.25; if (dt) disc.current!.rotation.z -= dt * 1.9 * ease((t - 1.6) / 1.5); });
  return <group position={[-0.98, 0, 0]} rotation={[-0.14, 0.2, 0.04]} scale={0.93}><Spin auto={0}>
    <mesh position-z={-0.12} castShadow receiveShadow><boxGeometry args={[3.45, 3.45, 0.035]} /><meshStandardMaterial color="#8d0321" roughness={0.6} /></mesh>
    <group ref={slide}><group ref={disc}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[1.64, 1.64, 0.035, 120]} /><meshPhysicalMaterial color={tint} roughness={0.32} clearcoat={0.8} /></mesh><mesh position-z={0.02}><ringGeometry args={[0.58, 1.62, 128, 1]} /><meshPhysicalMaterial color={tint} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.25} bumpMap={grooves} bumpScale={1.4} /></mesh><mesh position-z={0.026}><circleGeometry args={[0.58, 80]} /><meshStandardMaterial map={label} roughness={0.7} /></mesh><mesh position-z={0.03}><circleGeometry args={[0.045, 24]} /><meshBasicMaterial color="#1a0410" /></mesh></group><mesh position-z={0.03}><circleGeometry args={[1.62, 80]} /><meshBasicMaterial map={sheen} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh></group>
    <mesh position-z={0.09} castShadow receiveShadow><boxGeometry args={[3.45, 3.45, 0.035]} /><meshStandardMaterial map={sleeve} roughness={0.55} /></mesh>
  </Spin></group>;
}
