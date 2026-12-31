/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, by design */
"use client";
/* Development only: the 18 second Instagram reel, drawn one exact frame at a time by scripts/reel.mjs. */
import { Environment, Lightformer, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { glaze, lid, piping, side, type Shape } from "./cake/shapes";
import { heartShape, rand } from "./parts";
import { RealCrown, RealGiftBox, RealTeddy } from "./realistic";
import { Birthstone } from "./ring";
import { Watch } from "./treasures";

const W = 1080, H = 1920, TAU = Math.PI * 2, CUT = { party: 6, phone: 8, gifts: 11, end: 14.5, stop: 18 }, EACH = 0.7;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const out = (x: number) => 1 - (1 - clamp(x)) ** 3, back = (x: number, c = 1.7) => { const y = clamp(x) - 1; return 1 + (c + 1) * y ** 3 + c * y ** 2; };
const between = (t: number, a: number, b: number) => t >= a && t < b;
const geometry = (s: Shape) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s.position, 3)); g.setAttribute("normal", new THREE.BufferAttribute(s.normal, 3)); g.setAttribute("uv", new THREE.BufferAttribute(s.uv, 2)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); return g; };

/** Shown only between two moments. Everything inside keeps running, so slow reveals can start early. */
function During({ from, to, also, children }: { from: number; to: number; also?: [number, number]; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime; g.current!.visible = between(t, from, to) || (!!also && between(t, ...also)); });
  return <group ref={g} visible={false}><Suspense fallback={null}>{children}</Suspense></group>;
}

/* ------------------------------------------------------------------ the cake with 365 candles */
const TIERS = [[9.2, 1.5], [7.1, 1.5], [5, 1.5], [2.9, 1.5]], RINGS: [number, number][] = [[8.65, 0], [7.75, 0], [6.55, 1], [5.65, 1], [4.45, 2], [3.55, 2], [2.4, 3], [1.55, 3]];
const TOP = TIERS.reduce((s, [, h]) => s + h, 0), HERO = { y: TOP, tall: 1.75, wide: 0.15 }, WICK = HERO.y + HERO.tall;
const WAX = ["#3448c8", "#d11f3c", "#f0b22c", "#ee6aa3", "#fff1e2", "#7a3be0", "#35c58e"];
type One = { p: [number, number, number]; tall: number; wide: number; on: number; off: number; color: string };
const CANDLES: One[] = (() => {
  const sum = RINGS.reduce((s, [r]) => s + r, 0), count = RINGS.map(([r]) => Math.floor((364 * r) / sum)); let left = 364 - count.reduce((a, b) => a + b, 0); for (let i = 0; left > 0; i++, left--) count[i % count.length]++;
  const list: One[] = [{ p: [0, HERO.y, 0], tall: HERO.tall, wide: HERO.wide, on: -9, off: 99, color: "#d11f3c" }];
  RINGS.forEach(([r, tier], k) => { const y = TIERS.slice(0, tier + 1).reduce((s, [, h]) => s + h, 0), n = count[k], depth = RINGS.length - 1 - k; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + k * 0.4, turn = ((i / n + 0.25) % 1) * 0.42; list.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], tall: 0.92 + rand(i, k) * 0.2, wide: 0.075, on: 2.45 + depth * 0.27 + turn, off: 16.95 + (k / 8) * 0.5 + turn * 0.4, color: WAX[(i + k * 2) % WAX.length] }); } });
  return list;
})();
const LIT = "float on=smoothstep(aOn.x,aOn.x+.28,uT)*(1.-smoothstep(aOn.y,aOn.y+.25,uT));";

function Candles() {
  const wax = useRef<THREE.InstancedMesh>(null), wick = useRef<THREE.InstancedMesh>(null), time = useMemo(() => ({ value: 0 }), []);
  const kit = useMemo(() => {
    const on = new Float32Array(CANDLES.flatMap((c) => [c.on, c.off])), body = new THREE.LatheGeometry([[0, 0], [1, 0], [1, 0.2], [1, 0.4], [1, 0.6], [1, 0.8], [1.02, 0.95], [1.02, 0.975], [0.92, 1], [0.6, 0.985], [0, 0.965]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
    body.setAttribute("aOn", new THREE.InstancedBufferAttribute(on, 2));
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = time;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aOn; uniform float uT; varying float vOn; varying vec2 vWax;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${LIT} vOn=on; vWax=vec2(uv.x*6.2831853,position.y);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vOn; varying vec2 vWax;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.88,.82),smoothstep(.35,.6,cos(vWax.x*2.+vWax.y*11.)));").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(diffuseColor.rgb*.9+vec3(.6,.22,.04))*vOn*pow(vWax.y,5.)*.7;");
    };
    const f = new THREE.InstancedBufferGeometry(); f.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); f.setIndex([0, 1, 2, 0, 2, 3]); f.instanceCount = CANDLES.length;
    f.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(CANDLES.flatMap((c) => [c.p[0], c.p[1] + c.tall + 0.03, c.p[2]])), 3)); f.setAttribute("aOn", new THREE.InstancedBufferAttribute(on, 2)); f.setAttribute("aKind", new THREE.InstancedBufferAttribute(new Float32Array(CANDLES.flatMap((c, i) => [i ? 0.62 : 1.15, rand(i, 5) * 40])), 2));
    const flame = new THREE.ShaderMaterial({ uniforms: { uT: time }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 aPos; attribute vec2 aOn,aKind; uniform float uT; varying vec2 vP; varying float vOn,vSeed; void main(){ ${LIT} vOn=on; vSeed=aKind.y; vP=vec2(position.x,position.y);
        vec4 m=modelViewMatrix*vec4(aPos,1.); vec3 up=normalize(mix((viewMatrix*vec4(0.,1.,0.,0.)).xyz,vec3(0.,1.,0.),.45)); float pop=on*(1.+.5*exp(-pow((uT-aOn.x-.22)/.12,2.))); m.xyz+=vec3(1.,0.,0.)*position.x*aKind.x*.5*pop+up*(position.y*1.15-.07)*aKind.x*pop; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float uT; varying vec2 vP; varying float vOn,vSeed; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ float y=vP.y,t=uT+vSeed; float x=vP.x+(sin(t*2.7)*.10+sin(t*6.1+1.)*.05)*y*y+(n(vec2(y*3.-t*3.4,vSeed))-.5)*.34*y*y; float tall=.86+.1*sin(t*5.3)*n(vec2(t*2.,vSeed)); float q=clamp(y/tall,0.,1.);
        float w=.62*pow(q,.42)*pow(1.-q,.82)+.001, d=abs(x)/w; float body=smoothstep(1.,.35,d)*step(y,tall)*smoothstep(0.,.05,y); float core=smoothstep(.75,.0,d)*smoothstep(.06,.3,q)*(1.-smoothstep(.55,.95,q));
        vec3 c=mix(vec3(1.5,.36,.03),vec3(1.9,1.05,.26),core)*body; c+=vec3(1.2,1.1,.7)*core*body*.5; float blue=smoothstep(.2,.02,q)*body; c=mix(c,vec3(.12,.3,1.3),blue*.75);
        float glow=exp(-dot(vec2(x*2.2,(y-.36)*2.3),vec2(x*2.2,(y-.36)*2.3)))*.07*smoothstep(0.,.25,1.-abs(vP.x))*smoothstep(0.,.2,1.-y)*smoothstep(0.,.2,y); c+=vec3(1.,.42,.1)*glow; float a=body*.72*(1.-blue*.5); gl_FragColor=vec4(c*vOn,a*vOn); }` });
    return { body, m, f, flame, stick: new THREE.CylinderGeometry(0.014, 0.02, 0.16, 8) };
  }, [time]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    CANDLES.forEach((k, i) => { o.position.set(...k.p); o.rotation.y = i; o.scale.set(k.wide, k.tall, k.wide); o.updateMatrix(); wax.current!.setMatrixAt(i, o.matrix); wax.current!.setColorAt(i, c.set(k.color)); o.position.y += k.tall + 0.05; o.scale.setScalar(i ? 0.8 : 1.3); o.updateMatrix(); wick.current!.setMatrixAt(i, o.matrix); });
    for (const m of [wax, wick]) { m.current!.instanceMatrix.needsUpdate = true; if (m.current!.instanceColor) m.current!.instanceColor.needsUpdate = true; }
  }, []);
  useFrame(({ clock }) => { time.value = clock.elapsedTime; });
  return <><instancedMesh ref={wax} args={[kit.body, kit.m, CANDLES.length]} frustumCulled={false} castShadow receiveShadow /><instancedMesh ref={wick} args={[kit.stick, undefined, CANDLES.length]} frustumCulled={false}><meshStandardMaterial color="#1c0f0a" /></instancedMesh><mesh geometry={kit.f} material={kit.flame} frustumCulled={false} renderOrder={5} /></>;
}

function BigCake() {
  const near = useRef<THREE.PointLight>(null), warm = useRef<THREE.Group>(null);
  const tiers = useMemo(() => TIERS.map(([r, h], i) => ({ y: TIERS.slice(0, i).reduce((s, [, q]) => s + q, 0), side: geometry(side(r, h)), lid: geometry(lid(r, h)), glaze: geometry(glaze(r, h, Math.round(r * 7), 0.75, 0.12, Math.round(r * 230))), pipe: geometry(piping(r + 0.05, 0.1, 0.17, Math.round(r * 19))) })), []);
  useFrame(({ clock }) => { const t = clock.elapsedTime, all = smooth(2.5, 5, t) * (1 - smooth(17, 17.6, t)), f = 1 + 0.05 * Math.sin(t * 17) + 0.04 * Math.sin(t * 29); near.current!.intensity = 5 * f; warm.current!.children.forEach((l, i) => { (l as THREE.PointLight).intensity = all * (i ? 26 : 20) * f; }); });
  return <group>
    {tiers.map((k, i) => <group key={i} position-y={k.y}><mesh geometry={k.side} castShadow receiveShadow><meshStandardMaterial color={i % 2 ? "#f7a9c8" : "#fdebd9"} roughness={0.5} /></mesh><mesh geometry={k.lid} receiveShadow><meshStandardMaterial color="#fdebd9" roughness={0.5} /></mesh><mesh geometry={k.glaze} castShadow receiveShadow><meshPhysicalMaterial color={i % 2 ? "#8f0a20" : "#d4145a"} roughness={0.16} clearcoat={1} clearcoatRoughness={0.04} /></mesh><mesh geometry={k.pipe} castShadow receiveShadow><meshStandardMaterial color="#fff3e4" roughness={0.5} /></mesh></group>)}
    <mesh position-y={-0.12} receiveShadow><cylinderGeometry args={[10.6, 10.2, 0.24, 120]} /><meshStandardMaterial color="#d9a441" metalness={1} roughness={0.45} /></mesh>
    <mesh position-y={-0.3} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[70, 60]} /><meshStandardMaterial color="#2c0315" roughness={0.85} /></mesh>
    <pointLight ref={near} position={[0, WICK + 0.7, 0.3]} color="#ff9a44" distance={9} decay={1.7} />
    <group ref={warm}><pointLight position={[0, TOP + 5, 0]} color="#ff9d4d" distance={40} decay={1.35} />{[0, 1, 2, 3].map((i) => <pointLight key={i} position={[Math.cos(i * 1.57 + 0.6) * 13.5, 7.5, Math.sin(i * 1.57 + 0.6) * 13.5]} color="#ff8a3c" distance={22} decay={1.5} />)}</group>
    <Candles />
  </group>;
}

/* ------------------------------------------------------------------ the party */
const PARTY = ["#d00530", "#2536f0", "#ffcf2e", "#fff5fa", "#ff5fae", "#40dca5"];
function Confetti({ at, n = 420, power = 9, y = -4 }: { at: number; n?: number; power?: number; y?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => { const c = new THREE.Color(); for (let i = 0; i < n; i++) ref.current!.setColorAt(i, c.set(PARTY[i % PARTY.length])); }, [n]);
  useFrame(({ clock }) => {
    const t = Math.max(0, clock.elapsedTime - at);
    for (let i = 0; i < n; i++) { const a = rand(i, 1) * TAU, k = 1 - Math.exp(-3.2 * t), up = 0.55 + rand(i, 2) * 1.05, r = rand(i, 3) ** 0.6; o.position.set(Math.cos(a) * r * power * 0.55 * k + Math.sin(t * 3 + i) * 0.12, y + up * power * k - 0.9 * t ** 1.7, Math.sin(a) * r * power * 0.4 * k + 0.5); o.rotation.set(t * (3 + rand(i, 5) * 7) + i, t * 5 + i, a); o.scale.setScalar(t > 0 ? 0.6 + rand(i, 6) * 0.9 : 0); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><boxGeometry args={[0.15, 0.26, 0.012]} /><meshStandardMaterial roughness={0.35} /></instancedMesh>;
}
const FOIL = ["/balloons/3.webp", "/balloons/6.webp", "/balloons/5.webp"];
function Balloons() {
  const maps = useTexture(FOIL), g = useRef<THREE.Group>(null);
  useLayoutEffect(() => { for (const m of maps) { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; m.needsUpdate = true; } }, [maps]);
  useFrame(({ clock }) => { const t = clock.elapsedTime - CUT.party; g.current!.children.forEach((c, i) => { const k = back((t - i * 0.13) / 0.55, 2.2), away = smooth(1.62, 2, t); c.position.set((i - 1) * 1.62, -7 * (1 - k) - 0.7 + Math.sin(t * 2.1 + i * 1.3) * 0.13 + away * 11, i === 1 ? 0.35 : 0); c.rotation.set(0, Math.sin(t * 1.5 + i) * 0.3, (1 - k) * 0.6 + Math.sin(t * 1.8 + i * 2) * 0.06 + (i - 1) * -0.07); }); });
  return <group ref={g} scale={0.74}>{maps.map((m, i) => { const im = m.image as { width: number; height: number }; return <mesh key={i} renderOrder={i === 1 ? 2 : 1}><planeGeometry args={[(2.75 * im.width) / im.height, 2.75]} /><meshBasicMaterial map={m} transparent toneMapped={false} side={THREE.DoubleSide} /></mesh>; })}</group>;
}

/* ------------------------------------------------------------------ the phone and what flies into it */
const NOTES: [string, string, string][] = [["happy\nbirthday!!", "#ffdf4f", "#3d0319"], ["proud\nof you", "#ff97cb", "#3d0319"], ["to my\nfavourite\nhuman", "#2536f0", "#ffffff"], ["cake\nfirst.", "#d00530", "#ffffff"], ["miss you\nbestie", "#fff5fa", "#d00530"], ["level up!", "#7a2bf0", "#ffffff"]];
function noteArt([text, bg, ink]: [string, string, string], letter: boolean) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!; x.fillStyle = bg; x.fillRect(0, 0, 512, 512);
  if (letter) { x.strokeStyle = "rgba(61,3,25,.28)"; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(256, 270); x.lineTo(512, 0); x.stroke(); x.fillStyle = "#d00530"; x.beginPath(); x.arc(256, 262, 62, 0, 7); x.fill(); x.fillStyle = "#fff"; x.font = "70px Reel"; x.textAlign = "center"; x.fillText("M", 256, 288); }
  else { x.fillStyle = ink; x.font = "86px Reel"; x.textAlign = "center"; x.textBaseline = "middle"; const l = text.split("\n"); l.forEach((s, i) => x.fillText(s, 256, 256 + (i - (l.length - 1) / 2) * 96)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function Phone() {
  const screen = useTexture("/reel/phone.png"), g = useRef<THREE.Group>(null), fly = useRef<THREE.Group>(null), heart = useMemo(() => heartShape(0.3), []);
  const items = useMemo(() => Array.from({ length: 15 }, (_, i) => ({ letter: i % 4 === 3, art: noteArt(NOTES[i % NOTES.length], i % 4 === 3), heart: i % 6 === 5 })), []);
  const face = useMemo(() => { const w = 2.02, h = w * (844 / 390), r = 0.24, s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); const q = new THREE.ShapeGeometry(s, 16), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return q; }, []);
  useLayoutEffect(() => { screen.colorSpace = THREE.SRGBColorSpace; screen.anisotropy = 16; screen.needsUpdate = true; }, [screen]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime - CUT.phone, k = back(t / 0.7, 1.3), hit = items.reduce((s, _, i) => { const e = t - (0.55 + i * 0.1 + 1.35); return s + (e > 0 ? Math.exp(-e * 14) * Math.sin(e * 40) : 0); }, 0);
    g.current!.position.set(0, -9 * (1 - k) - 1.0, 0); g.current!.rotation.set(-0.08 + hit * 0.02, (1 - out(t / 1.1)) * -5.2 - 0.34 + t * 0.2, 0.05 * Math.sin(t * 1.4)); g.current!.scale.setScalar(1.14 + hit * 0.018);
    fly.current!.children.forEach((c, i) => { const p = clamp((t - 0.55 - i * 0.1) / 1.35), e = p * p * (3 - 2 * p), a = rand(i, 3) * TAU, sideX = i % 2 ? 1 : -1; const x0 = sideX * (3.6 + rand(i, 1)), y0 = (rand(i, 2) - 0.35) * 7, z0 = 4 + rand(i, 4) * 2; c.visible = p > 0 && p < 1; c.position.set(x0 * (1 - e) + Math.sin(e * Math.PI) * -sideX * 0.7, y0 * (1 - e) + Math.sin(e * Math.PI) * 1.1 - 0.95 * e, z0 * (1 - e) + 0.2 * e); c.rotation.set((1 - e) * 0.5 * Math.sin(a), (1 - e) * sideX * -0.6, (1 - e) * (a - 3) * 0.28 + sideX * 0.08); c.scale.setScalar((0.5 + 0.7 * Math.sin(Math.min(1, p * 1.5 + 0.2) * Math.PI * 0.5)) * (1 - 0.82 * smooth(0.72, 1, p))); });
  });
  return <><group ref={g}><RoundedBox args={[2.2, 4.56, 0.26]} radius={0.125} smoothness={8} castShadow><meshPhysicalMaterial color="#2b0b1a" metalness={0.9} roughness={0.2} clearcoat={1} /></RoundedBox><mesh geometry={face} position-z={0.134}><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
    <mesh position={[0, 2.03, 0.139]}><capsuleGeometry args={[0.055, 0.26, 6, 16]} /><meshBasicMaterial color="#0b0207" /></mesh></group>
    <group ref={fly}>{items.map((k, i) => <group key={i}>{k.heart ? <mesh geometry={heart} scale={0.5}><meshPhysicalMaterial color="#d00530" roughness={0.12} clearcoat={1} /></mesh> : <mesh castShadow><boxGeometry args={k.letter ? [1.55, 1.05, 0.03] : [1.25, 1.25, 0.02]} /><meshStandardMaterial map={k.art} roughness={0.7} /></mesh>}</group>)}</group></>;
}

/* ------------------------------------------------------------------ gifts */
const COPY = { serial: 7, finish: null, engraving: null, date: "2027-05-14" };
const GIFTS: { bg: string; el: ReactNode; s?: number; x?: number; y?: number }[] = [{ bg: "#ff97cb", el: <RealTeddy />, y: -0.75, s: 0.98 }, { bg: "#2536f0", el: <RealCrown copy={{ ...COPY, finish: "gold" }} />, y: -0.8, s: 0.9 }, { bg: "#ffcf2e", el: <Birthstone copy={{ ...COPY, finish: "gold", engraving: null }} />, y: -1.1, s: 0.9 }, { bg: "#7a2bf0", el: <Watch copy={{ ...COPY, finish: "gold" }} />, y: -1.0, s: 0.74, x: 0.25 }, { bg: "#d00530", el: <RealGiftBox />, y: -1.0, s: 0.88, x: -0.2 }];
function Gifts() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime - CUT.gifts; g.current!.children.forEach((c, i) => { const q = t - i * EACH, on = q >= 0 && q < EACH; c.visible = on; if (on) { c.scale.setScalar((GIFTS[i].s ?? 1) * (0.55 + 0.45 * back(q / 0.3, 2.4)) * (1 + q * 0.09)); c.rotation.y = (1 - out(q / 0.45)) * -1.5 + q * 0.25; } }); });
  return <group ref={g}>{GIFTS.map((x, i) => <group key={i} visible={false} position={[x.x ?? 0, x.y ?? 0, 0]}>{x.el}</group>)}</group>;
}

/* ------------------------------------------------------------------ camera, light and lens */
const eye = new THREE.Vector3(), aim = new THREE.Vector3();
/** Orbit round the big cake: angle, distance and height all move on one long curve, so the opening is a single shot. */
function orbit(t: number) {
  const end = t >= CUT.end, k = end ? 1 - smooth(16.75, 18, t) : smooth(1.9, 5.7, t), e = k * k * (3 - 2 * k), dist = 3.5 + 36 * e, a = end ? 0.55 + (t - CUT.end) * 0.11 + (1 - smooth(16.75, 18, t) - 1) * -0.0 : 0.55 - (1 - k) * 0.0 + (t / 6) * 1.5 * k;
  const angle = end ? 0.55 + (18 - t) * -0.16 : a, up = WICK + 0.62 + 17 * e; eye.set(Math.sin(angle) * dist, up, Math.cos(angle) * dist); aim.set(0, THREE.MathUtils.lerp(WICK + 0.66, 3.7, e), 0);
  return 30 + 16 * e;
}
function Director() {
  const { gl, scene, size } = useThree(), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, sun = useRef<THREE.DirectionalLight>(null), sky = useRef<THREE.HemisphereLight>(null);
  const lens = useMemo(() => { const target = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 }), c = new EffectComposer(gl, target), bloom = new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.6, 0.55, 1); c.addPass(new RenderPass(scene, camera)); c.addPass(bloom); c.addPass(new OutputPass()); return { c, bloom }; }, [gl, scene, camera, size]);
  const bg = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, dark = t < CUT.party || t >= CUT.end; let fov = 32;
    if (dark) { fov = orbit(t); bg.set("#14010a"); }
    else if (t < CUT.phone) { const q = t - CUT.party; eye.set(Math.sin(q * 0.5) * 0.7, 0.2, 13.5 - out(q / 0.5) * 1.6 - q * 0.35); aim.set(0, 0.1, 0); fov = 36; bg.set("#ff8fc6"); }
    else if (t < CUT.gifts) { const q = t - CUT.phone; eye.set(0, 0.3, 12.8 - q * 0.45); aim.set(0, 0, 0); fov = 36; bg.set("#40dca5"); }
    else { eye.set(0, 0.9, 12.6); aim.set(0, 0.1, 0); fov = 34; bg.set(GIFTS[Math.min(4, Math.floor((t - CUT.gifts) / EACH + 1e-6))].bg); }
    for (const at of [CUT.party, CUT.phone, CUT.gifts]) { const q = t - at; if (q >= 0 && q < 0.4) { eye.x += Math.sin(q * 60) * 0.12 * (1 - q / 0.4); eye.y += Math.cos(q * 48) * 0.1 * (1 - q / 0.4); } }
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(aim); camera.fov = fov; camera.near = 0.1; camera.far = 160; camera.updateProjectionMatrix(); scene.background = bg; scene.environmentIntensity = dark ? 0.1 : 0.85; scene.fog = dark ? (scene.fog ?? new THREE.Fog("#14010a", 55, 120)) : null;
    sun.current!.intensity = dark ? 0.05 : 2.6; sky.current!.intensity = dark ? 0.04 : 0.55; lens.bloom.strength = dark ? 0.2 : 0.04; lens.bloom.threshold = dark ? 0.95 : 1.4;
  });
  useFrame(() => lens.c.render(), 1);
  return <><hemisphereLight ref={sky} args={["#fff6ee", "#ff9fc8", 0.5]} /><directionalLight ref={sun} position={[-4.5, 9, 6]} color="#fff1e0" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.02}><orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 1, 26]} /></directionalLight>
    <Environment resolution={512} frames={1}><color attach="background" args={["#a0968a"]} /><Lightformer form="rect" intensity={6} color="#fff4e6" position={[-5, 2.5, 3]} scale={[1.6, 8, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={5} position={[4.5, 1, 5]} scale={[1, 7, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} /><Lightformer form="rect" intensity={3} color="#ffd9c0" position={[0, -1.5, 7]} scale={[8, 0.7, 1]} target={[0, 0, 0]} /></Environment></>;
}

/* ------------------------------------------------------------------ words, drawn flat over the picture */
type Line = { from: number; to: number; y: number; size: number; text: string; color: string; edge?: string; pill?: string };
const LINES: Line[] = [
  { from: 0.12, to: 2.35, y: 380, size: 118, text: "365 candles.", color: "#fff5fa" }, { from: 1.0, to: 2.35, y: 520, size: 118, text: "One is yours.", color: "#ffcf2e" },
  { from: 2.9, to: 5.85, y: 330, size: 104, text: "One for every", color: "#fff5fa" }, { from: 3.2, to: 5.85, y: 450, size: 104, text: "birthday in 2027", color: "#ffcf2e" },
  { from: 6.15, to: 7.9, y: 370, size: 112, text: "Your birthday", color: "#ffffff", edge: "#3d0319" }, { from: 6.5, to: 7.9, y: 498, size: 112, text: "gets its own page", color: "#ffdf4f", edge: "#3d0319" },
  { from: 8.2, to: 10.95, y: 285, size: 104, text: "Friends fill it with", color: "#ffffff", edge: "#3d0319" }, { from: 8.7, to: 10.95, y: 405, size: 104, text: "wishes and letters", color: "#ffdf4f", edge: "#3d0319" },
  { from: 11.02, to: 14.45, y: 340, size: 122, text: "3D gifts are", color: "#ffffff", edge: "#3d0319" }, { from: 11.35, to: 14.45, y: 478, size: 122, text: "coming too", color: "#ffffff", edge: "#3d0319" },
  { from: 14.65, to: 17.25, y: 380, size: 168, text: "Merrinow", color: "#fff5fa" }, { from: 14.95, to: 17.25, y: 520, size: 74, text: "Claim your day. It’s free.", color: "#ffcf2e" }, { from: 15.25, to: 17.25, y: 1400, size: 62, text: "merrinow.vercel.app", color: "#3d0319", pill: "#ff97cb" },
];
function words(x: CanvasRenderingContext2D, t: number) {
  x.textAlign = "left"; x.textBaseline = "middle"; x.lineJoin = "round";
  for (const l of LINES) {
    if (t < l.from || t > l.to) continue;
    let size = l.size; x.font = `${size}px Reel`; const wide = x.measureText(l.text).width; if (wide > 940) { size *= 940 / wide; x.font = `${size}px Reel`; }
    const parts = l.text.split(" "), space = x.measureText(" ").width, total = x.measureText(l.text).width, gone = smooth(l.to - 0.16, l.to, t); let at = W / 2 - total / 2;
    if (l.pill) { const k = back((t - l.from) / 0.4, 1.8); x.save(); x.translate(W / 2, l.y); x.scale(k * (1 - gone), k * (1 - gone)); x.fillStyle = l.pill; x.beginPath(); x.roundRect(-total / 2 - 54, -size * 0.92, total + 108, size * 1.84, size); x.fill(); x.fillStyle = l.color; x.fillText(l.text, -total / 2, size * 0.04); x.restore(); continue; }
    parts.forEach((w, i) => { const pw = x.measureText(w).width, q = (t - l.from - i * 0.09) / 0.34, k = back(q, 2.1); if (q > 0) { x.save(); x.globalAlpha = clamp(q * 4) * (1 - gone); x.translate(at + pw / 2, l.y + (1 - out(q)) * 60 - gone * 40); x.rotate((1 - k) * (i % 2 ? 0.16 : -0.16)); x.scale(k, k); if (l.edge) { x.strokeStyle = l.edge; x.lineWidth = size * 0.2; x.strokeText(w, -pw / 2, 0); } else if (t < CUT.party || t >= CUT.end) { x.shadowColor = "rgba(20,1,10,.85)"; x.shadowBlur = 34; } x.fillStyle = l.color; x.fillText(w, -pw / 2, 0); x.restore(); } at += pw + space; });
  }
  for (const c of [CUT.party, CUT.phone, CUT.gifts, CUT.gifts + EACH, CUT.gifts + EACH * 2, CUT.gifts + EACH * 3, CUT.gifts + EACH * 4, CUT.end]) { const q = t - c; if (q >= 0 && q < 0.16) { x.globalAlpha = (1 - q / 0.16) * (c === CUT.party ? 0.95 : 0.5); x.fillStyle = "#fff8ee"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } }
}

type Win = Window & { reelLoaded?: boolean; reel?: { at: (frame: number, subs: number, take: boolean, fps: number) => Promise<string | null> } };
function Recorder({ setBeat }: { setBeat: (n: number) => void }) {
  const advance = useThree((s) => s.advance), gl = useThree((s) => s.gl);
  useEffect(() => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!; let beat = -1;
    (window as Win).reel = { at: async (frame, subs, take, fps) => {
      const t0 = frame / fps, now = t0 < 5 ? 0 : t0 < 7 ? 1 : t0 < 9 ? 2 : t0 < 14.5 ? 3 : 4;
      if (now !== beat) { beat = now; setBeat(now); for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 40)); }
      for (let s = 0; s < subs; s++) { advance(t0 + (s / subs) * (0.3 / fps)); x.globalAlpha = 1 / (s + 1); x.drawImage(gl.domElement, 0, 0, W, H); }
      if (!take) return null; x.globalAlpha = 1; words(x, t0); return c.toDataURL("image/jpeg", 0.96).split(",")[1];
    } };
  }, [advance, gl, setBeat]);
  return null;
}

/** Pictures are ready before their scene needs them, so no shot can start empty. */
function Preload() { useTexture([...FOIL, "/reel/phone.png"]); useEffect(() => { (window as Win).reelLoaded = true; }, []); return null; }

export default function Reel() {
  const [beat, setBeat] = useState(0), [font, setFont] = useState(false);
  useEffect(() => { const f = new FontFace("Reel", "url(/reel/font.ttf)"); f.load().then(() => { document.fonts.add(f); setFont(true); }); }, []);
  if (!font) return null;
  return <div style={{ width: W, height: H, position: "fixed", inset: 0 }}><Canvas frameloop="never" dpr={1} shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}>
    <Suspense fallback={null}><Preload /></Suspense>
    <Director />
    <Suspense fallback={null}>
      <During from={0} to={CUT.party} also={[CUT.end, 99]}><BigCake /></During>
      {beat >= 1 && beat < 3 && <During from={CUT.party} to={CUT.phone}><Balloons /><Confetti at={CUT.party} /></During>}
      {beat >= 1 && beat < 4 && <During from={CUT.phone} to={CUT.gifts}><Phone /></During>}
      {beat >= 2 && beat < 4 && <During from={CUT.gifts} to={CUT.end}><Gifts /><Confetti at={CUT.gifts + EACH * 4} n={260} power={8} /></During>}
      <Recorder setBeat={setBeat} />
    </Suspense>
  </Canvas></div>;
}
