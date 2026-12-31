"use client";
import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gemOf } from "@/lib/scenes";
import type { Finish } from "@/lib/types";
import { ease, useOpened } from "./opened";
import { rand, Shadow, Spin } from "./parts";
import { cut, line, Metal, METAL, SERIF, useArt, type Copy } from "./treasures";

/* The birthstone: a halo ring in a velvet box. The stone is a true round brilliant, and light is followed through it facet by facet. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const deg = Math.PI / 180;
/** The 73 facets of a round brilliant with a girdle radius of 1, as planes: direction and distance. */
const FACETS: number[][] = (() => {
  const out: number[][] = [[0, 1, 0, 0.322]], put = (n: number, turn: number, tilt: number, up: number, d: number) => { for (let i = 0; i < n; i++) { const a = (i * 360 / n + turn) * deg; out.push([Math.cos(a) * Math.sin(tilt * deg), up * Math.cos(tilt * deg), Math.sin(a) * Math.sin(tilt * deg), d]); } }, s = (x: number) => Math.sin(x * deg), c = (x: number) => Math.cos(x * deg);
  put(8, 22.5, 20, 1, s(20) * 0.56 * c(22.5) + c(20) * 0.322); put(8, 0, 34.5, 1, s(34.5) + c(34.5) * 0.02); put(16, 11.25, 41, 1, s(41) * c(11.25) + c(41) * 0.02);
  put(16, 11.25, 90, 1, c(11.25)); put(8, 0, 40.8, -1, s(40.8) + c(40.8) * 0.02); put(16, 11.25, 42.3, -1, s(42.3) * c(11.25) + c(42.3) * 0.02);
  return out;
})();
/** The solid those planes enclose: every corner is where three of them meet inside all the others. */
let solid: THREE.BufferGeometry | null = null;
function brilliant() {
  if (solid) return solid;
  const P = FACETS.map(([x, y, z, d]) => ({ n: new THREE.Vector3(x, y, z), d })), on: THREE.Vector3[][] = P.map(() => []), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { a.crossVectors(P[i].n, P[j].n); if (a.lengthSq() < 1e-6) continue; for (let k = j + 1; k < P.length; k++) {
    const det = a.dot(P[k].n); if (Math.abs(det) < 1e-5) continue;
    v.copy(b.crossVectors(P[j].n, P[k].n)).multiplyScalar(P[i].d).add(c.crossVectors(P[k].n, P[i].n).multiplyScalar(P[j].d)).addScaledVector(a, P[k].d).divideScalar(det);
    if (P.some((q) => q.n.dot(v) > q.d + 1e-4)) continue;
    for (const m of [i, j, k]) if (!on[m].some((w) => w.distanceToSquared(v) < 1e-6)) on[m].push(v.clone()); } }
  const pos: number[] = [], nor: number[] = [];
  P.forEach(({ n }, i) => { const f = on[i]; if (f.length < 3) return; const mid = f.reduce((s, w) => s.add(w), new THREE.Vector3()).divideScalar(f.length), u = f[0].clone().sub(mid).normalize(), w = new THREE.Vector3().crossVectors(n, u), at = (q: THREE.Vector3) => { const r = q.clone().sub(mid); return Math.atan2(r.dot(w), r.dot(u)); }; f.sort((x, y) => at(x) - at(y));
    for (let k = 1; k < f.length - 1; k++) for (const q of [f[0], f[k], f[k + 1]]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); } });
  solid = new THREE.BufferGeometry(); solid.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); solid.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return solid;
}
/** Light bends in, travels to the next facet, partly leaves and partly bounces, five times over. The stone's colour comes from how far
 *  it travelled, the rainbow from each colour bending differently. The lights stay put while the stone turns, which makes it sparkle. */
const GEM = {
  v: "varying vec3 vL,vN,vC; varying mat3 vM; void main(){ vL=position; vN=normal; vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vM=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  f: `varying vec3 vL,vN,vC; varying mat3 vM; uniform vec4 uP[${FACETS.length}]; uniform vec3 uSoak; uniform float uIor,uFire;
float lamp(vec3 d,vec3 at,float size,float soft){ return smoothstep(size-soft,size,dot(d,normalize(at))); }
vec3 room(vec3 l){ vec3 d=vM*l; float t=.05+.32*smoothstep(-.2,1.,d.y);
  vec3 c=vec3(t)*vec3(1.,.93,.95); c+=vec3(1.,.97,.92)*(lamp(d,vec3(-.6,.7,.5),.93,.05)*4.2+lamp(d,vec3(.15,1.,.25),.95,.03)*4.6+lamp(d,vec3(.35,.45,1.),.985,.01)*5.5); c+=vec3(.86,.92,1.)*(lamp(d,vec3(.9,.45,.35),.95,.03)*4.+lamp(d,vec3(-.95,.15,.2),.97,.02)*3.+lamp(d,vec3(-.25,.35,1.),.99,.008)*5.);
  float g=sin(d.x*11.+.6)*sin(d.y*10.+1.2)*sin(d.z*11.-.4); return c+smoothstep(.42,.62,g)*2.6*smoothstep(-.5,.3,d.y); }
void main(){ vec3 o=vL,v=normalize(vL-vC),n=normalize(vN); float f0=pow((uIor-1.)/(uIor+1.),2.),f=f0+(1.-f0)*pow(1.-max(dot(-v,n),0.),5.);
  vec3 col=room(reflect(v,n))*f*.55,d=refract(v,n,1./uIor); float left=1.-f,far=0.;
  for(int b=0;b<5;b++){ float t=1e5; vec3 m=vec3(0.,1.,0.); for(int i=0;i<${FACETS.length};i++){ float k=dot(d,uP[i].xyz); if(k>1e-4){ float x=(uP[i].w-dot(o,uP[i].xyz))/k; if(x<t){t=x;m=uP[i].xyz;} } }
    t=max(t,0.); far+=t; o+=d*t-m*1e-4; float c=dot(d,m); vec3 soak=exp(-uSoak*far);
    if(uIor*uIor*(1.-c*c)<1.){ float r=f0+(1.-f0)*pow(1.-c,3.); vec3 a=refract(d,-m,uIor-uFire),e=refract(d,-m,uIor),g=refract(d,-m,uIor+uFire); if(dot(a,a)<.5)a=e; if(dot(g,g)<.5)g=e; col+=left*(1.-r)*soak*vec3(room(a).r,room(e).g,room(g).b)*1.55; left*=r; if(left<.03)break; }
    d=reflect(d,m); }
  col+=left*exp(-uSoak*far)*.3; gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` };
function Gem({ color }: { color: string }) {
  const g = useMemo(() => brilliant(), []), u = useMemo(() => { const c = new THREE.Color(color), soak = (x: number) => -Math.log(Math.max(x, 0.012)) * 0.42, pale = Math.min(c.r, c.g, c.b) > 0.6; return { uP: { value: FACETS.map((p) => new THREE.Vector4(...(p as [number, number, number, number]))) }, uSoak: { value: new THREE.Vector3(soak(c.r), soak(c.g), soak(c.b)) }, uIor: { value: pale ? 2.42 : 1.95 }, uFire: { value: pale ? 0.05 : 0.035 } }; }, [color]);
  return <mesh geometry={g} castShadow><shaderMaterial vertexShader={GEM.v} fragmentShader={GEM.f} uniforms={u} /></mesh>;
}
const R = 0.66, STONE = 0.45, HEAD = R + 0.44;
/** A band with a soft D profile, slimmer where it meets the stone. */
function band() {
  const g = new THREE.TorusGeometry(R, 1, 20, 160), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const a = g.attributes.uv.getX(i) * Math.PI * 2, b = g.attributes.uv.getY(i) * Math.PI * 2, top = Math.max(0, Math.sin(a)) ** 2, out = Math.cos(b), r = R + (out > 0 ? out * 0.06 : out * 0.035); p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * (0.115 - top * 0.045)); }
  g.computeVertexNormals(); return g;
}
/** Eight claws in pairs, a gallery under the stone and the seat that holds the small diamonds. */
function setting() {
  const claw = (a: number) => { const at = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, HEAD + y, Math.sin(a) * r), tip = new THREE.SphereGeometry(0.03, 14, 10); tip.scale(1, 0.75, 1); tip.translate(...at(STONE * 0.85, 0.075).toArray()); return [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(0.09, -0.42), at(0.27, -0.2), at(STONE * 0.98, -0.02), at(STONE * 0.98, 0.04), at(STONE * 0.85, 0.075)]), 26, 0.021, 9), tip]; };
  const hoop = (r: number, y: number, t: number) => { const g = new THREE.TorusGeometry(r, t, 12, 90); g.rotateX(Math.PI / 2); g.translate(0, HEAD + y, 0); return g; };
  return mergeGeometries([...[0, 1, 2, 3].flatMap((k) => [-0.1, 0.1].flatMap((s) => claw((k + 0.5) * Math.PI / 2 + s))), hoop(0.27, -0.2, 0.02), hoop(STONE + 0.065, -0.045, 0.046), hoop(0.1, -0.41, 0.045)].map((g) => { g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; }))!;
}
/** The small white diamonds: a halo round the stone and a row down each shoulder. */
function Diamonds() {
  const ref = useRef<THREE.InstancedMesh>(null), HALO = 24, ROW = 9, n = HALO + ROW * 2;
  useLayoutEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { if (i < HALO) { const a = (i / HALO) * Math.PI * 2; o.position.set(Math.cos(a) * (STONE + 0.068), HEAD + 0.002, Math.sin(a) * (STONE + 0.068)); o.rotation.set(Math.sin(a) * 0.22, i * 1.3, -Math.cos(a) * 0.22); o.scale.setScalar(0.057); }
    else { const k = i - HALO, side = k < ROW ? 1 : -1, a = Math.PI / 2 - side * (0.36 + (k % ROW) * 0.112); o.position.set(Math.cos(a) * (R + 0.062), Math.sin(a) * (R + 0.062), 0); o.rotation.set(0, 0, a - Math.PI / 2); o.scale.setScalar(0.046); } o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; }, [n]);
  const g = useMemo(() => brilliant(), []);
  return <instancedMesh ref={ref} args={[g, undefined, n]}><meshPhysicalMaterial color="#f4f8ff" metalness={0.92} roughness={0.03} clearcoat={1} iridescence={0.6} iridescenceIOR={1.8} /></instancedMesh>;
}
const Glints = ({ pose }: { pose: React.RefObject<THREE.Group | null> }) => {
  const star = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; x.translate(64, 64); for (const [w, len] of [[3.2, 62], [2.2, 40]]) for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + (len < 50 ? Math.PI / 4 : 0)); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.lineTo(len, 0); x.lineTo(0, w); x.fill(); x.restore(); } return new THREE.CanvasTexture(c); }, []);
  useOpened((t) => pose.current?.children.forEach((s, i) => { const k = t < 2.2 ? 0 : Math.max(0, Math.sin(t * (0.9 + i * 0.13) + i * 2.4)) ** 14; s.scale.setScalar(0.001 + k * (0.42 - i * 0.05)); }));
  return <group ref={pose}>{[[-0.22, 0.17, 0.2], [0.3, 0.11, 0.2], [0.02, 0.02, 0.5], [-0.5, 0.03, -0.05]].map(([x, y, z], i) => <sprite key={i} position={[x, HEAD + y, z]} scale={0.001} renderOrder={5}><spriteMaterial map={star} blending={THREE.AdditiveBlending} depthTest={false} transparent toneMapped={false} /></sprite>)}</group>;
};
const cloth = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!, d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 90 + rand(i) * 130; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 2.4); return t; }; })();
const Velvet = () => <meshPhysicalMaterial color="#4a0719" roughness={0.98} sheen={1} sheenRoughness={0.42} sheenColor="#e0577f" bumpMap={cloth()} bumpScale={0.9} envMapIntensity={0.5} />;
const Satin = ({ dim = false }: { dim?: boolean }) => <meshPhysicalMaterial color={dim ? "#8d7f7a" : "#b3a49c"} roughness={0.5} sheen={0.8} sheenRoughness={0.35} sheenColor="#fff6ee" bumpMap={cloth()} bumpScale={0.2} envMapIntensity={0.7} />;
const W = 2.5, D = 2.05;
/** A thin polished rim with rounded corners. */
function rim() {
  const box = (s: THREE.Shape | THREE.Path, w: number, d: number, r: number) => { const x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }, s = box(new THREE.Shape(), W - 0.02, D - 0.02, 0.2) as THREE.Shape; s.holes.push(box(new THREE.Path(), W - 0.15, D - 0.15, 0.15) as THREE.Path);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return g;
}
export function Birthstone({ copy }: { copy: Copy }) {
  const [name, color] = gemOf(copy.date), lid = useRef<THREE.Group>(null), up = useRef<THREE.Group>(null), lean = useRef<THREE.Group>(null), glint = useRef<THREE.Group>(null), lamp = useRef<THREE.PointLight>(null), bulb = useRef<THREE.MeshBasicMaterial>(null), finish: Finish = copy.finish ?? "gold";
  const g = useMemo(() => ({ band: band(), setting: setting(), rim: rim() }), []);
  const foil = useArt(1024, 300, (x, w, h) => { const m = x.createLinearGradient(0, 0, w, h); m.addColorStop(0, METAL[finish] ?? METAL.gold!); m.addColorStop(0.45, "#fff3d6"); m.addColorStop(0.6, METAL[finish] ?? METAL.gold!); m.addColorStop(1, METAL[finish] ?? METAL.gold!); x.fillStyle = m; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(58,29,8,.6)"; x.lineWidth = 4; x.strokeRect(22, 22, w - 44, h - 44); cut(x, () => { line(x, copy.engraving || `For ${MONTHS[(Number(copy.date.slice(5, 7)) || 1) - 1]}`, w / 2, 122, 116, w - 120, SERIF, "italic"); line(x, copy.serial ? `${name}, No. ${String(copy.serial).padStart(3, "0")}` : name, w / 2, 224, 60, w - 160); }); }, `${finish}|${copy.engraving}|${copy.serial}|${copy.date}`);
  useOpened((t) => { const open = ease((t - 0.4) / 1.5), k = ease((t - 1.3) / 1.7); lid.current!.rotation.x = -open * 1.78; lamp.current!.intensity = ease((t - 1.1) / 0.5) * 3.6; bulb.current!.color.setScalar(0.25 + ease((t - 1.1) / 0.5) * 1.6); up.current!.position.y = 0.78 + k * 0.96; lean.current!.rotation.x = 0.12 + k * 0.6; up.current!.rotation.y = k * (Math.sin(t * 0.6) * 0.62 + 0.18); });
  return <group position-y={-1.75} rotation-x={0.12} scale={1.2}><Shadow r={2.5} y={-0.02} opacity={0.6} /><Spin auto={0}>
    <RoundedBox args={[W, 1, D]} radius={0.2} smoothness={8} position-y={0.5} castShadow receiveShadow><Velvet /></RoundedBox><mesh geometry={g.rim} position-y={0.985} castShadow receiveShadow><Metal finish={finish} rough={0.16} /></mesh>
    {[-1, 1].map((s) => <RoundedBox key={s} args={[W - 0.2, 0.5, (D - 0.24) / 2]} radius={0.2} smoothness={8} position={[0, 0.86, s * (D - 0.2) / 4]} castShadow receiveShadow><Satin /></RoundedBox>)}
    <RoundedBox args={[1.62, 0.5, 0.06]} radius={0.025} smoothness={4} position={[0, 0.46, D / 2 + 0.01]}><Metal finish={finish} /></RoundedBox><mesh position={[0, 0.46, D / 2 + 0.0415]}><planeGeometry args={[1.56, 0.45]} /><meshStandardMaterial map={foil} metalness={0.8} roughness={0.3} /></mesh>
    <mesh position={[0, 0.9, D / 2 + 0.01]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.075, 0.085, 0.07, 40]} /><Metal finish={finish} rough={0.12} /></mesh>
    <group ref={up} position-y={0.78}><group ref={lean}><mesh geometry={g.band} castShadow><Metal finish={finish} rough={0.1} /></mesh><mesh geometry={g.setting} castShadow><Metal finish={finish} rough={0.14} /></mesh><Diamonds /><group position-y={HEAD} scale={STONE}><Gem color={color} /></group><Glints pose={glint} /></group></group>
    <group position={[0, 1.03, -D / 2 + 0.03]} ref={lid}><group position={[0, 0, D / 2 - 0.03]}><RoundedBox args={[W, 0.62, D]} radius={0.2} smoothness={8} position-y={0.32} castShadow receiveShadow><Velvet /></RoundedBox><mesh geometry={g.rim} position-y={-0.012}><Metal finish={finish} rough={0.16} /></mesh><RoundedBox args={[W - 0.2, 0.16, D - 0.2]} radius={0.075} smoothness={6} position-y={0.03} receiveShadow><Satin dim /></RoundedBox>
      <group position={[0, -0.055, D / 2 - 0.24]}><mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.075, 0.085, 0.03, 32]} /><Metal finish={finish} /></mesh><mesh position-y={-0.02} scale={[1, 0.4, 1]}><sphereGeometry args={[0.055, 24, 14]} /><meshBasicMaterial ref={bulb} toneMapped={false} color="#444" /></mesh><pointLight ref={lamp} position={[0, -0.35, 0]} color="#fff0dc" intensity={0} distance={5} decay={1.8} /></group></group></group>
  </Spin></group>;
}
