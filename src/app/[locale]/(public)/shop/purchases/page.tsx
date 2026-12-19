"use client";

import ShopModuleNav from "@/components/shop/ShopModuleNav";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShopOrdersService } from "@/lib/services/ShopOrdersService";
import { InvoicesService } from "@/lib/services/InvoicesService";
import { PaymentsService } from "@/lib/services/PaymentsService";
import { monitorYowyobCheckout, openYowyobCheckoutPopup } from "@/lib/yowyobCheckout";
import { formatPrice } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { CreditCard, Download, FileText, Loader2, Receipt } from "lucide-react";

export default function PurchasesPage() {
  const locale = useLocale();
  const t = useTranslations("ShopModule");
  const queryClient = useQueryClient();

  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const stopMonitorRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopMonitorRef.current?.();
    };
  }, []);

  const { data: purchases, isLoading } = useQuery({
    queryKey: ["my-purchases"],
    queryFn: () => ShopOrdersService.getMyPurchases(),
  });

  const { data: invoices } = useQuery({
    queryKey: ["my-invoices"],
    queryFn: () => InvoicesService.getMyPurchases(),
  });

  const { data: payments } = useQuery({
    queryKey: ["my-payment-history"],
    queryFn: () => PaymentsService.getPaymentHistory(),
  });

  const handlePayOrder = async (orderId: string) => {
    stopMonitorRef.current?.();
    const paymentWindow = openYowyobCheckoutPopup();
    setPayingOrderId(orderId);
    try {
      const res = await ShopOrdersService.checkoutOrder(orderId);
      const checkoutUrl = res.checkoutUrl || res.redirectUrl;
      if (checkoutUrl) {
        stopMonitorRef.current = monitorYowyobCheckout({
          referenceId: orderId,
          sessionId: res.sessionId || res.checkoutSessionId,
          checkoutUrl,
          popup: paymentWindow,
          onPaid: () => {
            setPayingOrderId(null);
            toast.success("Paiement confirmé !");
            queryClient.invalidateQueries({ queryKey: ["my-purchases"] });
            queryClient.invalidateQueries({ queryKey: ["my-invoices"] });
            queryClient.invalidateQueries({ queryKey: ["my-payment-history"] });
          },
          onFailed: (reason) => {
            setPayingOrderId(null);
            toast.error(reason ? `Paiement non abouti (${reason}).` : "Le paiement a échoué ou a été annulé.");
          },
          onClosed: () => {
            setPayingOrderId(null);
          },
          onTimeout: () => {
            setPayingOrderId(null);
            toast.error("Session expirée. Relancez le paiement.");
          },
        });
      } else {
        try { paymentWindow?.close(); } catch { /* ignore */ }
        setPayingOrderId(null);
        toast.error("Impossible d'ouvrir la session YowYob Payment.");
      }
    } catch (err) {
      try { paymentWindow?.close(); } catch { /* ignore */ }
      setPayingOrderId(null);
      toast.error(err, "Erreur lors du paiement");
    }
  };

  const handleDownloadPdf = async (invoiceNumber: string) => {
    try {
      await InvoicesService.downloadPdf(invoiceNumber);
    } catch (err) {
      toast.error(err, "Téléchargement impossible");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-10">
      <section className="reveal mb-8 rounded-[2rem] border border-foreground/10 bg-background/80 p-8">
        <p className="text-xs uppercase tracking-[0.4em] text-accent">{t("purchasesEyebrow")}</p>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl md:text-5xl">{t("purchasesTitle")}</h1>
        <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base text-foreground/70">
          {t("purchasesDescription")}
        </p>
      </section>

      <ShopModuleNav />

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="animate-pulse h-32 bg-foreground/5 rounded-3xl"></div>
          ))}
        </div>
      ) : (
        <section className="space-y-4">
          {(purchases || []).length === 0 ? (
            <div className="py-20 text-center border border-dashed border-foreground/10 rounded-[2rem]">
              <p className="text-foreground/40 italic">{t("noPurchases")}</p>
            </div>
          ) : (
            (purchases || []).map((purchase) => {
              const inv = invoices?.find((i: any) => i.orderId === purchase.id || i.order?.id === purchase.id);
              const isPending = purchase.status === "PENDING_PAYMENT";

              return (
                <article key={purchase.id} className="rounded-3xl border border-foreground/10 bg-background/80 p-6 transition-all hover:border-accent/20">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <p className="font-serif text-2xl tracking-tighter">
                        {t("ref")}: {purchase.id?.slice(0, 8).toUpperCase()}
                      </p>
                      {purchase.artistName && (
                        <p className="text-xs text-foreground/50">Atelier : {purchase.artistName}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                        purchase.status === "PAID" || purchase.status === "DELIVERED"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                          : isPending
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-600"
                          : "border-accent/20 bg-accent/5 text-accent"
                      }`}>
                        {purchase.status ? t(`statuses.${purchase.status}`) : purchase.status}
                      </span>

                      {isPending && purchase.id && (
                        <button
                          onClick={() => handlePayOrder(purchase.id!)}
                          disabled={payingOrderId === purchase.id}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-widest hover:bg-foreground transition-all disabled:opacity-50"
                        >
                          {payingOrderId === purchase.id ? <Loader2 size={12} className="animate-spin" /> : <CreditCard size={12} />}
                          {payingOrderId === purchase.id ? "Paiement en cours…" : "Payer maintenant"}
                        </button>
                      )}

                      {inv?.invoiceNumber && (
                        <button
                          onClick={() => handleDownloadPdf(inv.invoiceNumber)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-foreground/15 text-[10px] font-bold uppercase tracking-widest hover:border-accent hover:text-accent transition-all"
                        >
                          <Download size={12} /> Facture PDF
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-6 text-sm sm:grid-cols-3 border-t border-foreground/5 pt-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-foreground/30 mb-1">{t("totalAmount")}</p>
                      <p className="font-bold">{formatPrice(purchase.totalAmount || 0)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-foreground/30 mb-1">{t("items")}</p>
                      <p className="font-medium">
                        {purchase.items?.map((it) => `${it.productName} (x${it.quantity})`).join(", ") || t("artworksCount", { count: purchase.items?.length || 0 })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-foreground/30 mb-1">{t("date")}</p>
                      <p className="font-medium">{purchase.createdAt ? new Date(purchase.createdAt).toLocaleDateString(locale) : t("notAvailable")}</p>
                    </div>
                  </div>

                  {inv && (
                    <div className="mt-4 pt-3 border-t border-foreground/5 flex items-center gap-2 text-xs text-foreground/60">
                      <FileText size={14} className="text-accent" />
                      <span>Facture N° <strong className="text-foreground">{inv.invoiceNumber}</strong> ({inv.status})</span>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Historique des paiements */}
      {payments && payments.length > 0 && (
        <section className="rounded-[2rem] border border-foreground/10 bg-background/80 p-8 space-y-4">
          <div className="flex items-center gap-2">
            <Receipt size={18} className="text-accent" />
            <h2 className="font-serif text-2xl">Historique de mes paiements</h2>
          </div>
          <div className="divide-y divide-foreground/5">
            {payments.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium">
                    {p.referenceType} #{p.referenceId?.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="text-xs text-foreground/40">
                    {p.provider || "YOWYOB_PAYMENT"} · {p.method || "WALLET"} · {p.createdAt ? new Date(p.createdAt).toLocaleString(locale) : ""}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold">{formatPrice(p.amount || 0)}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    p.status === "SUCCEEDED"
                      ? "bg-emerald-500/10 text-emerald-600"
                      : p.status === "FAILED"
                      ? "bg-rose-500/10 text-rose-500"
                      : "bg-amber-500/10 text-amber-600"
                  }`}>
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
