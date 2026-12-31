import { Candle } from "@/components/ui/Candle";
import { requireUser } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
import type { WishBack } from "@/lib/types";
import { WishBackList } from "../WishBackList";
export default async function Page() {
  const people = await svc<WishBack[]>("wish_back_list", { p_user: (await requireUser()).id });
  return <><h1 className="text-[clamp(2.75rem,7vw,6rem)]">Wish them back</h1><p className="mb-10 mt-4 max-w-prose text-xl">People who sent you something and have a birthday page of their own. Anonymous senders are never listed.</p>{people.length ? <WishBackList people={people} />
    : <div className="nothing"><div className="nothing-art"><Candle lit={false} /></div><div><h2 className="text-[clamp(2rem,4vw,3.25rem)]">Nobody here yet</h2><p className="mt-3 max-w-[40ch] text-xl">When someone wishes you and joins, their birthday shows up here so you can return it.</p></div></div>}</>;
}
