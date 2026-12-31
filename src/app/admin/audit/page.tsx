import Link from "next/link";
import { when } from "@/lib/format";
import { requireAdmin } from "@/lib/server/guard";
import { svc } from "@/lib/server/supabase";
type L = { id: number; admin_username: string; action: string; target_type: string; target_id: string | null; details: Record<string, unknown>; created_at: string };
export const metadata = { title: "Audit log" };
export default async function Page({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  const a = await requireAdmin(), log = await svc<L[]>("admin_audit", { p_admin: a.id, p_before: Number((await searchParams).before) || null });
  return <div className="grid gap-6"><h1 className="text-5xl">Audit log</h1>{!log.length && <p>Nothing recorded yet.</p>}<ul className="adm-rows">{log.map((l) => <li key={l.id} className="px-[1.1rem] py-3"><p><strong>{l.admin_username}</strong> {l.action} <span className="text-(--soft)">{when(l.created_at)}</span></p><p className="break-all text-base">{l.target_type} {l.target_id}</p><details><summary className="link text-base">Details</summary><pre className="overflow-x-auto whitespace-pre-wrap break-all text-sm">{JSON.stringify(l.details, null, 2)}</pre></details></li>)}</ul>{log.length === 50 && <Link className="btn btn-sm btn-quiet justify-self-start" href={`?before=${log[49].id}`}>Older</Link>}</div>;
}
