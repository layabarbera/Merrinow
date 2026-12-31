"use client";
import dynamic from "next/dynamic";
export const YearCake = dynamic(() => import("./YearCake"), { ssr: false });
export const WaysShot = dynamic(() => import("./WaysShot"), { ssr: false });
export const CandleShot = dynamic(() => import("./CandleShot"), { ssr: false });
export const LampShot = dynamic(() => import("./LampShot"), { ssr: false });
/** 3D loads after the page is readable and never blocks it. */
export const PersonCake = dynamic(() => import("./PersonCake"), { ssr: false });
export const GiftStage = dynamic(() => import("./GiftStage"), { ssr: false });
export const Reel = dynamic(() => import("./Reel"), { ssr: false });
export const Ad = dynamic(() => import("./Ad"), { ssr: false });
export const Together = dynamic(() => import("./Together"), { ssr: false });
export const First = dynamic(() => import("./First"), { ssr: false });
export const Hook = dynamic(() => import("./Hook"), { ssr: false });
