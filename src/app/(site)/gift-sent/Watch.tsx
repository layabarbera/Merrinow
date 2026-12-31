"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useOrder } from "@/components/ui/useOrder";
/** Redraws the page as soon as the payment is confirmed. */
export function Watch({ gift }: { gift: string }) {
  const router = useRouter(), { order } = useOrder(gift, true);
  useEffect(() => { if (order) router.refresh(); }, [order, router]);
  return null;
}
