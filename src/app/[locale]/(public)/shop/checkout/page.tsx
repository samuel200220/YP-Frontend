"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { Loader2 } from "lucide-react";

/** Redirige l'ancienne maquette /shop/checkout vers la vraie page /checkout. */
export default function ShopCheckoutRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/checkout");
  }, [router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="animate-spin text-accent" size={32} />
    </div>
  );
}
