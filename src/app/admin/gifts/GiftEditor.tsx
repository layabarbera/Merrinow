"use client";
import { useState } from "react";
import { saveGift } from "@/app/actions/admin";
import { GiftStage } from "@/components/three/lazy";
import { ActionForm } from "@/components/ui/admin";
import { FINISH, RARITY, SCENE_NAMES } from "@/lib/scenes";
import type { Finish, Rarity, SceneName } from "@/lib/types";
export type G = { id: string; slug: string; name: string; description: string; scene: SceneName; category_id: number; is_active: boolean; display_order: number; price_minor: number; used: number; thumbnail: string | null; rarity: Rarity; edition_size: number | null; minted: number; drop_date: string | null; finishes: Finish[]; engravable: boolean };
export function GiftEditor({ gift, categories }: { gift?: G; categories: { id: number; name: string }[] }) {
  const [scene, setScene] = useState<SceneName>(gift?.scene ?? "giftbox"), [show, setShow] = useState(false), [rarity, setRarity] = useState<Rarity>(gift?.rarity ?? "everyday"), l = "grid gap-1 font-bold", f = "field font-normal";
  return (
    <div className="grid gap-5 lg:grid-cols-2"><ActionForm action={saveGift} clear={!gift}>
      {gift ? <input type="hidden" name="id" value={gift.id} /> : <label className={l}>Short id<input name="slug" required pattern="[a-z0-9\-]{2,40}" title="2 to 40 lowercase letters, numbers or hyphens" placeholder="golden-balloon" className={f} /></label>}
      <label className={l}>Name<input name="name" required maxLength={60} defaultValue={gift?.name} className={f} /></label><label className={l}>Description<textarea name="description" maxLength={240} rows={2} defaultValue={gift?.description} className={f} /></label>
      <div className="grid grid-cols-3 gap-3"><label className={l}>Category<select name="category_id" defaultValue={gift?.category_id} className={f}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className={l}>3D scene<select name="scene" value={scene} onChange={(e) => setScene(e.target.value as SceneName)} className={f}>{SCENE_NAMES.map((s) => <option key={s}>{s}</option>)}</select></label><label className={l}>Order<input name="display_order" type="number" min={0} defaultValue={gift?.display_order ?? 99} className={f} /></label></div>
      <div className="grid gap-3 sm:grid-cols-3"><label className={l}>Price in rupees<input name="price" type="number" required min={1} max={10000} step={1} defaultValue={gift ? gift.price_minor / 100 : 9} className={f} /></label><label className={l}>Rarity<select name="rarity" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)} className={f}>{(Object.keys(RARITY) as Rarity[]).map((r) => <option key={r} value={r}>{RARITY[r].name}</option>)}</select></label>
        {rarity !== "everyday" && <label className={l}>How many exist<input name="edition_size" type="number" min={Math.max(1, gift?.minted ?? 1)} placeholder="No limit" defaultValue={gift?.edition_size ?? ""} className={f} /></label>}{rarity === "oneday" && <label className={l}>Its day<input name="drop_date" type="date" required min="2027-01-01" max="2027-12-31" defaultValue={gift?.drop_date ?? ""} className={f} /></label>}</div>
      <p>{RARITY[rarity].rule}{rarity === "oneday" ? " It stays hidden until that day begins, and only people born on it can receive it." : ""}{gift && gift.minted > 0 ? ` ${gift.minted} numbered so far.` : ""}</p>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2"><legend className="mb-1 font-bold">Finishes the sender can choose</legend>{(Object.keys(FINISH) as Finish[]).map((x) => <label key={x} className="flex items-center gap-2"><input type="checkbox" name="finishes" value={x} className="check" defaultChecked={gift?.finishes.includes(x)} />{FINISH[x].name}</label>)}</fieldset>
      <label className="flex items-center gap-3"><input type="checkbox" name="engravable" className="check" defaultChecked={gift?.engravable} />Can be engraved</label>
      <label className={l}>Thumbnail (optional, replaces the built-in one)<input name="thumbnail" type="file" accept="image/png,image/jpeg,image/webp" className={f} /></label>
      <label className="flex items-center gap-3"><input type="checkbox" name="is_active" className="check" defaultChecked={gift?.is_active ?? true} />Available to send</label>
      <div className="flex gap-3"><button className="btn btn-sm btn-blue">Save gift</button><button type="button" className="btn btn-sm btn-quiet" onClick={() => setShow(!show)}>{show ? "Hide preview" : "Preview"}</button></div>
    </ActionForm>{show && <div className="overflow-hidden rounded-3xl bg-frosting"><GiftStage scene={scene} name="Preview" className="h-80 w-full" /></div>}</div>
  );
}
