import Image from "next/image";
import { saveCategory } from "@/app/actions/admin";
import { ActionForm } from "@/components/ui/admin";
import { num, rupees } from "@/lib/format";
import { NIGHT, RARITY, thumb } from "@/lib/scenes";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import { GiftEditor, type G } from "./GiftEditor";
export const metadata = { title: "Gifts" };
export default async function Page() {
  const a = await requireAdmin(), d = await svc<{ gifts: G[]; categories: { id: number; name: string; display_order: number }[] }>("admin_gifts", { p_admin: a.id });
  return (
    <div className="grid gap-8"><h1 className="text-5xl">Gifts</h1>
      <ul className="adm-rows">{d.gifts.map((g) => <li key={g.id} className="rounded-2xl bg-white"><details className="p-4"><summary className="grid grid-cols-[2.75rem_1fr_auto] items-center gap-x-4 md:grid-cols-[2.75rem_1.6fr_1.4fr_.6fr_.8fr_6rem]"><Image src={thumb(g)} alt="" width={44} height={44} unoptimized={!!g.thumbnail} className={`rounded-xl ${NIGHT.includes(g.scene) ? "bg-dark" : "bg-frosting"}`} /><strong>{g.name}</strong><span className="max-md:hidden">{RARITY[g.rarity].name}{g.edition_size ? `, ${g.minted} of ${g.edition_size}` : ""}</span><span>{rupees(g.price_minor)}</span><span className="max-md:hidden">Sold {num(g.used)}</span><span className={`tag justify-self-start max-md:hidden ${g.is_active ? "tag-good" : ""}`}>{g.is_active ? "Available" : "Off"}</span></summary><div className="mt-4 border-t border-(--line) pt-4"><GiftEditor gift={g} categories={d.categories} /></div></details></li>)}</ul>
      <section className="rounded-2xl bg-white p-5"><h2 className="mb-4 text-2xl">Add a gift</h2><GiftEditor categories={d.categories} /></section>
      <section><h2 className="mb-3 text-2xl">Categories</h2><div className="grid gap-3">{[...d.categories, { id: 0, name: "", display_order: d.categories.length + 1 }].map((c) => <ActionForm key={c.id} action={saveCategory} clear={!c.id} className="flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={c.id} /><input name="name" required maxLength={40} defaultValue={c.name} placeholder="New category" aria-label="Category name" className="field w-56" /><input name="display_order" type="number" defaultValue={c.display_order} aria-label="Order" className="field w-24" /><button className="btn btn-sm btn-quiet">{c.id ? "Save" : "Add"}</button></ActionForm>)}</div></section>
      <p>Every gift is paid. Changing a price affects new orders only. To stop all sales, use Settings.</p>
    </div>
  );
}
