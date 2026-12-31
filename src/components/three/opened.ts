"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { useReducedMotion } from "./Stage";
export const ease = (x: number) => { const y = Math.min(Math.max(x, 0), 1); return 1 - (1 - y) ** 3; };
/** Seconds since this gift was opened. With reduced motion it jumps to the finished pose. */
export function useOpened(fn: (t: number, dt: number) => void) {
  const t = useRef(0), still = useReducedMotion();
  useFrame((_, dt) => { t.current += Math.min(dt, 0.05); fn(still ? 6 : t.current, still ? 0 : Math.min(dt, 0.05)); });
}
