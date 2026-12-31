"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ease, useOpened } from "./opened";
import { rand, Shadow, Spin, starShape } from "./parts";
import { cut, line, Metal, METAL, SERIF, turned, useArt, type Copy } from "./treasures";
/* Everyday gifts with real materials: fur, petals, satin and polished metal. */
const back = (x: number) => { const c = 1.4, y = Math.min(Math.max(x, 0), 1) - 1; return 1 + (c + 1) * y ** 3 + c * y ** 2; };
const quiet = () => null; // decorative meshes that must not catch the pointer

/* ------------------------------------------------------------------ satin ribbon */
const Satin = ({ color = "#e9b22a" }: { color?: string }) => <meshPhysicalMaterial color={color} roughness={0.36} sheen={1} sheenRoughness={0.3} sheenColor="#fff2d8" clearcoat={0.25} side={THREE.DoubleSide} />;
function strip(points: number[][], w: number, taper = 0.45) {
  const pts = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(50), N = 50, M = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], l = Math.hypot(q.x - o.x, q.y - o.y) || 1, k = taper + (1 - taper) * Math.max(0, Math.sin((Math.PI * i) / N)) ** 0.6; for (let j = 0; j <= M; j++) { const v = (j / M) * 2 - 1, c = v * v * 0.045; pos.push(p.x - ((q.y - o.y) / l) * c, p.y + ((q.x - o.x) / l) * c, v * w * 0.5 * k); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function SatinBow({ color }: { color?: string }) {
  const g = useMemo(() => { const loop = [[0, 0.02], [0.35, 0.34], [0.85, 0.62], [1.18, 0.5], [1.14, 0.2], [0.75, 0.06], [0.35, 0.03], [0, 0.02]], small = [[0, 0.06], [0.2, 0.42], [0.52, 0.8], [0.78, 0.78], [0.76, 0.5], [0.45, 0.24], [0.2, 0.1], [0, 0.06]], tail = [[0, 0.05], [0.4, 0.09], [0.85, 0.02], [1.25, 0.05]];
    return mergeGeometries([...[0.15, Math.PI + 0.15, Math.PI / 2 + 0.2, -Math.PI / 2 + 0.1].map((r) => strip(loop, 0.46).rotateY(r)), ...[0.95, 0.95 + Math.PI, -0.65, -0.65 + Math.PI].map((r) => strip(small, 0.42).rotateY(r)), ...[-0.55, 2.2].map((r) => strip(tail, 0.42, 0.75).rotateY(r))])!; }, []);
  return <><mesh geometry={g} castShadow receiveShadow><Satin color={color} /></mesh><mesh position-y={0.2} scale={[1, 0.8, 1]} castShadow><sphereGeometry args={[0.24, 30, 20]} /><Satin color={color} /></mesh></>;
}

/* ------------------------------------------------------------------ teddy: fur drawn as many thin shells */
type Ball = [x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, hair: number];
const FUR = "#a8622c", PALE = "#ecc795", PAD = "#d9a07a";
const fuzz = (balls: Ball[]) => mergeGeometries(balls.map(([x, y, z, a, b, c, color, hair]) => { const g = new THREE.SphereGeometry(1, 34, 24), n = g.attributes.position.count, k = new THREE.Color(color), col = new Float32Array(n * 3), len = new Float32Array(n).fill(hair); for (let i = 0; i < n; i++) k.toArray(col, i * 3); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aHair", new THREE.BufferAttribute(len, 1)); return g.scale(a, b, c).translate(x, y, z); }))!;
const SHELLS = 18;
const fur = () => new THREE.ShaderMaterial({ vertexColors: true, uniforms: THREE.UniformsUtils.merge([{ uSun: { value: new THREE.Vector3(-0.42, 0.8, 0.42) } }]),
  vertexShader: `attribute float aHair, aShell; varying vec3 vP,vN,vC,vV; varying float vK,vTuft; vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);} float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=0.;for(int z=0;z<2;z++)for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 o=vec3(x,y,z);vec3 w=mix(1.-f,f,o);a+=w.x*w.y*w.z*h3(i+o).x;}return a;} void main(){ vK=aShell; vTuft=n(position*6.); vC=color; vP=position; vec3 n=normalize(normal); vec3 p=position+n*aHair*vK; p.y-=aHair*vK*vK*.34; p.x+=sin(position.y*7.+position.z*5.)*aHair*vK*vK*.25; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*n); vV=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec3 vP,vN,vC,vV; varying float vK,vTuft; uniform vec3 uSun; vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
  void main(){ vec3 q=vP*40.; vec3 r=h3(floor(q)); float best=length(fract(q)-(.32+.36*r)),tall=r.y;
  float len=.35+.65*tall; if(vK>.02&&(vK>len||best>.56*(1.-vK/len*.7)))discard;
  float l=max(dot(vN,uSun)*.62+.38,0.); float rim=pow(1.-max(dot(vN,vV),0.),3.); vec3 c=vC*(.72+.42*vTuft)*mix(.30,1.18,pow(vK,.7)); c*=mix(vec3(.42,.32,.34),vec3(1.22,1.14,1.02),l); c+=vC*rim*.55*vK*vec3(1.,.86,.8); gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
function Fur({ balls }: { balls: Ball[] }) {
  const kit = useMemo(() => { const g = new THREE.InstancedBufferGeometry(), b = fuzz(balls); g.index = b.index; for (const k of ["position", "normal", "color", "aHair"]) g.setAttribute(k, b.attributes[k]); g.instanceCount = SHELLS; g.setAttribute("aShell", new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1)); return { g, m: fur(), solid: b }; }, [balls]);
  return <><mesh geometry={kit.g} material={kit.m} frustumCulled={false} raycast={quiet} /><mesh geometry={kit.solid} castShadow scale={0.99}><meshBasicMaterial color="#4a240c" /></mesh></>;
}
const BODY: Ball[] = [[0, -0.55, 0, 0.98, 1.06, 0.88, FUR, 0.13], [0, -0.52, 0.36, 0.66, 0.76, 0.6, PALE, 0.11], [0, 0.95, 0, 0.92, 0.84, 0.82, FUR, 0.13], [0, 0.74, 0.62, 0.42, 0.34, 0.36, PALE, 0.07],
  ...[-1, 1].flatMap((s): Ball[] => [[s * 0.7, 1.62, -0.02, 0.32, 0.32, 0.19, FUR, 0.12], [s * 0.7, 1.6, 0.1, 0.2, 0.2, 0.12, PALE, 0.06], [s * 0.62, -1.4, 0.42, 0.4, 0.42, 0.54, FUR, 0.12], [s * 0.62, -1.38, 0.86, 0.26, 0.28, 0.14, PAD, 0.03]]), [-1.12, -0.38, 0.18, 0.28, 0.6, 0.3, FUR, 0.12]];
const ARM: Ball[] = [[0, -0.5, 0, 0.28, 0.6, 0.29, FUR, 0.12], [0, -0.92, 0.17, 0.16, 0.17, 0.12, PAD, 0.03]];
const Glass = ({ color = "#160805" }: { color?: string }) => <meshPhysicalMaterial color={color} roughness={0.05} clearcoat={1} clearcoatRoughness={0} envMapIntensity={2} />;
export function RealTeddy() {
  const arm = useRef<THREE.Group>(null), all = useRef<THREE.Group>(null);
  useOpened((t, dt) => { arm.current!.rotation.z = 2.35 + Math.sin(t * 5.4) * 0.26 * Math.min(1, t) * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.8 + 0.6))); all.current!.scale.setScalar(Math.max(0.001, back(t / 0.7))); if (dt) { all.current!.rotation.z = Math.sin(t * 1.2) * 0.025; all.current!.rotation.y = Math.sin(t * 0.6) * 0.16; } });
  const nose = useMemo(() => { const c = new THREE.CatmullRomCurve3([[-0.17, 0.6, 0.93], [-0.08, 0.55, 0.985], [0, 0.62, 1], [0.08, 0.55, 0.985], [0.17, 0.6, 0.93]].map((p) => new THREE.Vector3(...p))); return new THREE.TubeGeometry(c, 40, 0.018, 8); }, []);
  return <group position-y={-0.5}><Shadow r={2.3} y={-1.84} opacity={0.5} /><Spin auto={0}><group ref={all}><Fur balls={BODY} /><group ref={arm} position={[0.86, 0.1, 0.1]}><Fur balls={ARM} /></group>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.31, 1.1, 0.84]} scale={[1, 1.1, 0.7]}><sphereGeometry args={[0.105, 30, 22]} /><Glass /></mesh>)}<mesh position={[0, 0.88, 1.02]} scale={[0.155, 0.105, 0.09]}><sphereGeometry args={[1, 30, 20]} /><Glass color="#2a1008" /></mesh><mesh geometry={nose} position-z={0.05}><meshStandardMaterial color="#2a1008" roughness={0.8} /></mesh>
    <group position={[0, 0.12, 0.84]} rotation={[1.2, 0, 0]} scale={0.38}><SatinBow color="#c20a2e" /></group></group></Spin></group>;
}

/* ------------------------------------------------------------------ roses that open */
/** One rose, tight or open. Both have the same points, so one can melt into the other. */
function rose(open: number) {
  const list: THREE.BufferGeometry[] = [], P = 21, U = 9, V = 9;
  for (let i = 0; i < P; i++) {
    const f = i / (P - 1), turn = i * 2.399, R = 0.05 + 0.31 * f ** 0.9, H = 0.62 - 0.1 * f, wide = 2.1 - 0.7 * f + (f < 0.2 ? 0.7 : 0), lean = open * (0.05 + 0.42 * f ** 1.8), curl = open * f ** 2, pos: number[] = [], idx: number[] = [];
    for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) { const a = (u / U) * 2 - 1, b = v / V, w = wide * (0.42 + 0.58 * Math.sin(Math.min(1, b * 1.25) * Math.PI * 0.5)) * (1 - 0.3 * b ** 5), th = turn + a * w * 0.55, r = R * (0.3 + 0.7 * Math.sqrt(b)) + lean * b ** 2 + curl * 0.16 * b ** 6 - a * a * 0.03 * (1 - open) + Math.sin(a * 4 + i) * 0.03 * b * open, y = H * b * (1 - 0.13 * a * a * b) - curl * 0.26 * b ** 5 - lean * 0.2 * b; pos.push(Math.cos(th) * r, y, Math.sin(th) * r); }
    for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) { const p = v * (U + 1) + u, q = p + U + 1; idx.push(p, q, q + 1, p, q + 1, p + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const col = new Float32Array((pos.length / 3) * 3); for (let k = 0; k < pos.length / 3; k++) { const b = Math.floor(k / (U + 1)) / V, s = (0.5 + 0.5 * b) * (0.72 + 0.28 * f); col.set([s, s, s], k * 3); } g.setAttribute("color", new THREE.BufferAttribute(col, 3)); list.push(g);
  }
  return mergeGeometries(list)!;
}
const leaf = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.24, 0.28, 0, 0.75); s.quadraticCurveTo(-0.24, 0.28, 0, 0); const g = new THREE.ShapeGeometry(s, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.5 - p.getY(i) ** 2 * 0.3); g.computeVertexNormals(); return g; };
const STEMS: [number, number, number, string][] = [[0, 1.5, 0.05, "#b5051f"], [0.72, 1.28, 0.2, "#f4b3c3"], [-0.74, 1.3, 0.1, "#f7e6d3"], [0.4, 1.05, 0.72, "#f7e6d3"], [-0.36, 1.02, 0.74, "#d4214a"], [0.42, 1.36, -0.6, "#d4214a"], [-0.42, 1.38, -0.62, "#f4b3c3"], [1.02, 0.9, 0.62, "#b5051f"], [-1.04, 0.9, 0.5, "#f4b3c3"], [0.02, 0.86, 1.14, "#f4b3c3"]];
export function RealBouquet() {
  const all = useRef<THREE.Group>(null), heads = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const g = rose(0.12), full = rose(0.62); g.morphAttributes.position = [full.attributes.position]; g.morphAttributes.normal = [full.attributes.normal];
    const paper = new THREE.CylinderGeometry(1.42, 0.24, 2.5, 160, 24, true), p = paper.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = (y + 1.25) / 2.5, k = 1 + (Math.sin(a * 11) * 0.055 + Math.sin(a * 23 + 1) * 0.02) * (0.3 + t); p.setXYZ(i, x * k, y + (Math.sin(a * 3 + 0.6) * 0.17 + Math.sin(a * 7) * 0.06) * t ** 3 - (Math.sin(a) > 0 ? Math.sin(a) * 0.42 * t ** 2 : 0), z * k); } paper.computeVertexNormals();
    const leaves = mergeGeometries(Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.75 + rand(i, 1) * 0.65; return leaf().rotateX(0.75 + rand(i, 2) * 0.4).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * r, 0.62 + rand(i, 3) * 0.32, Math.sin(a) * r); }))!;
    const breath = mergeGeometries(Array.from({ length: 110 }, (_, i) => { const a = rand(i, 4) * 6.28, r = 0.35 + rand(i, 5) * 1.05, s = 0.03 + rand(i, 6) * 0.035; return new THREE.IcosahedronGeometry(s, 1).translate(Math.cos(a) * r, 1.5 - r * 0.42 + rand(i, 7) * 0.55, Math.sin(a) * r); }))!;
    const band = new THREE.CylinderGeometry(0.62, 0.47, 0.34, 80, 4, true); return { g, paper, leaves, breath, band };
  }, []);
  useLayoutEffect(() => { heads.current!.children.forEach((c) => (c as THREE.Mesh).updateMorphTargets()); }, [kit]);
  useOpened((t, dt) => { all.current!.scale.setScalar(Math.max(0.001, back(t / 0.8))); if (dt) all.current!.rotation.z = Math.sin(t * 0.9) * 0.02; heads.current!.children.forEach((c, i) => { const m = c as THREE.Mesh; if (m.morphTargetInfluences) m.morphTargetInfluences[0] = ease((t - 0.5 - i * 0.16) / 2.6); }); });
  return <group position-y={-0.45} rotation-x={0.12}><Spin auto={0.16}><group ref={all} scale={1.18}>
    <group ref={heads}>{STEMS.map(([x, y, z, c], i) => <mesh key={i} geometry={kit.g} position={[x, y - 0.35, z]} rotation={[z * 0.75, i * 1.7, -x * 0.75]} scale={0.92} castShadow receiveShadow><meshPhysicalMaterial vertexColors color={c} roughness={0.62} sheen={0.7} sheenRoughness={0.45} sheenColor="#ffd9dc" side={THREE.DoubleSide} /></mesh>)}</group>
    <mesh geometry={kit.leaves} castShadow receiveShadow><meshPhysicalMaterial color="#2f6b2f" roughness={0.5} clearcoat={0.25} side={THREE.DoubleSide} /></mesh><mesh geometry={kit.breath} castShadow><meshStandardMaterial color="#fffaf2" roughness={0.8} /></mesh>
    <mesh geometry={kit.paper} position-y={-0.42} castShadow receiveShadow><meshStandardMaterial color="#d9b48c" roughness={0.85} side={THREE.DoubleSide} /></mesh><mesh geometry={kit.band} position-y={-1.02}><Satin color="#c20a2e" /></mesh><group position={[0, -1.02, 0.56]} rotation={[1.4, 0, 0]} scale={0.62}><SatinBow color="#c20a2e" /></group>
  </group></Spin></group>;
}

/* ------------------------------------------------------------------ gift box with light inside */
export function RealGiftBox() {
  const lid = useRef<THREE.Group>(null), box = useRef<THREE.Group>(null), glow = useRef<THREE.PointLight>(null), star = useRef<THREE.Group>(null), dust = useRef<THREE.InstancedMesh>(null), W = 2.3, H = 1.9, N = 150;
  const g = useMemo(() => ({ star: starShape(0.28) }), []), o = useMemo(() => new THREE.Object3D(), []);
  useOpened((t) => {
    const shake = t < 0.9 ? Math.sin(t * 34) * 0.045 * Math.min(1, t * 2) : 0; box.current!.rotation.z = shake;
    const k = ease((t - 0.9) / 1.1); lid.current!.position.set(k * 1.72, H - 0.02 + Math.sin(Math.min(1, k) * Math.PI) * 1.15 - k * (H - 0.35), k * -0.35); lid.current!.rotation.z = -k * 1.24;
    glow.current!.intensity = k * 26 * (0.9 + 0.1 * Math.sin(t * 7)); const up = ease((t - 1.15) / 1.5); star.current!.position.y = 0.7 + up * 2.35 + Math.sin(t * 1.4) * 0.06 * up; star.current!.rotation.y = t * 0.9; star.current!.scale.setScalar(Math.max(0.001, up * 0.62));
    for (let i = 0; i < N; i++) { const q = t - 1 - rand(i, 1) * 3.2, life = q > 0 ? (q % 3.2) / 3.2 : 0, a = rand(i, 2) * 6.28 + life * 1.4, r = rand(i, 3) * (0.5 + life * 1.5); o.position.set(Math.cos(a) * r, 1.1 + life * 3.2, Math.sin(a) * r); o.rotation.set(t * 2 + i, t * 3, 0); o.scale.setScalar(q > 0 ? Math.sin(life * Math.PI) * (0.5 + rand(i, 4)) : 0); o.updateMatrix(); dust.current!.setMatrixAt(i, o.matrix); } dust.current!.instanceMatrix.needsUpdate = true;
  });
  const card = <meshPhysicalMaterial color="#b00826" roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.4} />;
  return <group position={[-0.35, -1.85, 0]} rotation-x={0.12}><Shadow r={2.3} y={0.01} opacity={0.5} /><Spin auto={0} start={0.62}><group ref={box}>
    {[0, 1, 2, 3].map((i) => <group key={i} rotation-y={(i * Math.PI) / 2}><mesh position={[0, H / 2, W / 2 - 0.03]} castShadow receiveShadow><boxGeometry args={[W, H, 0.06]} />{card}</mesh><mesh position={[0, H / 2, W / 2 + 0.008]}><boxGeometry args={[0.38, H, 0.018]} /><Satin /></mesh></group>)}<mesh position-y={0.03}><boxGeometry args={[W - 0.13, 0.05, W - 0.13]} /><meshStandardMaterial color="#5a0012" /></mesh>
    <pointLight ref={glow} position-y={1.1} color="#ffc46a" distance={7} intensity={0} /><group ref={star}><mesh geometry={g.star} castShadow><meshStandardMaterial color={METAL.gold} metalness={1} roughness={0.18} envMapIntensity={1.6} /></mesh></group>
    <instancedMesh ref={dust} args={[undefined, undefined, N]} frustumCulled={false}><octahedronGeometry args={[0.035]} /><meshStandardMaterial color="#ffd98a" emissive="#ffb648" emissiveIntensity={1.4} metalness={0.6} roughness={0.3} /></instancedMesh>
    <group ref={lid} position-y={H}><mesh position-y={0.03} castShadow receiveShadow><boxGeometry args={[W + 0.15, 0.5, W + 0.15]} />{card}</mesh>{[0, Math.PI / 2].map((r) => <mesh key={r} position-y={0.036} rotation-y={r}><boxGeometry args={[0.39, 0.516, W + 0.18]} /><Satin /></mesh>)}<group position-y={0.3} scale={0.92}><SatinBow /></group></group>
  </group></Spin></group>;
}

/* ------------------------------------------------------------------ trophy and crown: polished, engraved, in three metals */
export function RealTrophy({ copy }: { copy: Copy }) {
  const all = useRef<THREE.Group>(null);
  const g = useMemo(() => ({ cup: turned([[0, 0], [0.62, 0.02], [0.6, 0.1], [0.2, 0.22], [0.12, 0.5], [0.2, 0.62], [0.15, 0.74], [0.3, 0.9], [0.78, 1.2], [1.02, 1.75], [1.08, 2.4], [1.15, 2.46], [1.1, 2.5], [1, 2.42], [0.94, 1.78], [0.68, 1.28], [0, 1.02]], 140), base: turned([[0, 0], [1.02, 0], [1.04, 0.06], [0.98, 0.12], [0.88, 0.17], [0.84, 0.62], [0.88, 0.68], [0.86, 0.74], [0, 0.74]], 90), ear: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.02, 2.15], [1.4, 2.32], [1.62, 2], [1.5, 1.5], [1.12, 1.2], [0.86, 1.3]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, 0.065, 14) }), []);
  const plate = useArt(1024, 330, (x, w, h) => { x.fillStyle = METAL[copy.finish ?? "gold"] ?? METAL.gold!; x.fillRect(0, 0, w, h); x.strokeStyle = "#3a1d08"; x.lineWidth = 3; x.strokeRect(16, 16, w - 32, h - 32); cut(x, () => { line(x, copy.engraving || "First place", w / 2, 130, 124, w - 110, SERIF, "italic"); line(x, "in being my person", w / 2, 246, 60, w - 150); }); }, `${copy.finish}|${copy.engraving}`);
  useOpened((t) => { all.current!.scale.setScalar(Math.max(0.001, back(t / 0.8))); all.current!.rotation.y = -(1 - ease(t / 2.4)) * 6.28 + Math.sin(t * 0.6) * 0.22 * ease((t - 2) / 2); });
  return <group position-y={-1.75} scale={1.12}><Shadow r={2.2} opacity={0.5} /><Spin auto={0}><group ref={all}><mesh geometry={g.base} castShadow receiveShadow><meshPhysicalMaterial color="#2b0d14" roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} /></mesh><mesh position-y={0.4} rotation-y={-0.68}><cylinderGeometry args={[0.878, 0.895, 0.4, 50, 1, true, 0, 1.36]} /><meshStandardMaterial map={plate} metalness={0.85} roughness={0.28} envMapIntensity={1.4} /></mesh>
    <group position-y={0.74}><mesh geometry={g.cup} castShadow receiveShadow><meshStandardMaterial color={METAL[copy.finish ?? "gold"] ?? METAL.gold} metalness={1} roughness={0.14} envMapIntensity={1.5} side={THREE.DoubleSide} /></mesh>{[0, Math.PI].map((r) => <mesh key={r} geometry={g.ear} rotation-y={r} castShadow><Metal finish={copy.finish} rough={0.14} /></mesh>)}</group></group></Spin></group>;
}
export function RealCrown({ copy }: { copy: Copy }) {
  const drop = useRef<THREE.Group>(null), R = 1.35, N = 8;
  const g = useMemo(() => {
    const points = 256, rows = 26, pos: number[] = [], idx: number[] = [], top = (a: number) => 0.62 + 1.02 * Math.abs(Math.cos((a * N) / 2)) ** 2.6 + 0.16 * Math.abs(Math.sin((a * N) / 2)) ** 8, shell = (d: number) => { const s = pos.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= points; i++) { const a = (i / points) * Math.PI * 2, y = (j / rows) * top(a), r = R + 0.17 * (y / 1.6) ** 2 + d; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } for (let j = 0; j < rows; j++) for (let i = 0; i < points; i++) { const a = s + j * (points + 1) + i, b = a + points + 1; if (d) idx.push(a, a + 1, b + 1, a, b + 1, b); else idx.push(a, b + 1, a + 1, a, b, b + 1); } };
    shell(0.03); shell(0); const c = new THREE.BufferGeometry(); c.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); c.setIndex(idx); c.computeVertexNormals();
    return { body: c, beads: mergeGeometries([0.06, 0.56].flatMap((y) => Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * Math.PI * 2; return new THREE.SphereGeometry(0.045, 10, 8).translate(Math.sin(a) * (R + 0.05), y, Math.cos(a) * (R + 0.05)); })))!, cap: new THREE.SphereGeometry(1.3, 60, 30, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1) };
  }, []);
  const words = copy.engraving || "Main character", band = useArt(2048, 180, (x, w, h) => { x.fillStyle = METAL[copy.finish ?? "gold"] ?? METAL.gold!; x.fillRect(0, 0, w, h); cut(x, () => line(x, words, w / 2, h / 2, 118, w - 160, SERIF, "italic")); }, `${words}|${copy.finish}`);
  useOpened((t) => { const k = Math.min(t / 1.1, 1); drop.current!.position.y = Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 1.4 * 3.4; drop.current!.rotation.y = Math.sin(t * 0.55) * 0.35 * ease((t - 1) / 2); });
  return <group position-y={-1.15} rotation-x={0.3} scale={1.22}><Shadow r={2.1} opacity={0.5} /><Spin auto={0}><group ref={drop}>
    <mesh geometry={g.cap} position-y={0.12}><meshPhysicalMaterial color="#7a0a24" roughness={0.95} sheen={1} sheenRoughness={0.35} sheenColor="#ff7f9c" /></mesh><mesh geometry={g.body} castShadow receiveShadow><meshStandardMaterial color={METAL[copy.finish ?? "gold"] ?? METAL.gold} metalness={1} roughness={0.17} envMapIntensity={1.5} side={THREE.DoubleSide} /></mesh><mesh geometry={g.beads} castShadow><Metal finish={copy.finish} /></mesh>
    <mesh position-y={0.31} rotation-y={-0.75}><cylinderGeometry args={[R + 0.045, R + 0.045, 0.27, 60, 1, true, 0, 1.5]} /><meshStandardMaterial map={band} metalness={0.85} roughness={0.28} envMapIntensity={1.4} /></mesh>
    {Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, c = ["#a3051f", "#1a34c4", "#0c8a4e"][i % 3]; return <group key={i} rotation-y={a}><mesh position={[0, 1.72, R + 0.21]} castShadow><sphereGeometry args={[0.105, 30, 20]} /><meshPhysicalMaterial color="#fff6ee" roughness={0.18} sheen={1} sheenColor="#ffd9e4" clearcoat={0.6} /></mesh><group position={[0, 0.98, R + 0.12]} rotation-x={-0.12}><mesh scale={[0.13, 0.19, 0.075]}><sphereGeometry args={[1, 28, 18]} /><meshPhysicalMaterial color={c} roughness={0.04} clearcoat={1} emissive={c} emissiveIntensity={0.25} envMapIntensity={2.4} /></mesh><mesh scale={[1, 1.42, 1]}><torusGeometry args={[0.137, 0.02, 10, 40]} /><Metal finish={copy.finish} /></mesh></group></group>; })}
  </group></Spin></group>;
}
