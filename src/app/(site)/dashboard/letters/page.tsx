import { Collection } from "../Collection";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) { return <Collection kind="letter" sp={await searchParams} />; }
