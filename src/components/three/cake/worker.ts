import { buildCake, paintMarks } from "./shapes";
const shapes = buildCake(), marks = paintMarks();
const hand = Object.values(shapes).flatMap((s) => [s.position.buffer, s.normal.buffer, s.uv.buffer, s.index.buffer]) as Transferable[];
(self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage({ shapes, marks }, marks ? [...hand, marks.wall, marks.top] : hand);
