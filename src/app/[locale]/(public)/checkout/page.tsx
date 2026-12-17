"use client";

import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { formatPrice } from "@/lib/utils";
import { ArrowLeft, CheckCircle2, Loader2, MapPin, AlertCircle, ExternalLink, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ShopOrdersService } from "@/lib/services/ShopOrdersService";
import { monitorYowyobCheckout, openYowyobCheckoutPopup } from "@/lib/yowyobCheckout";
import { toast } from "@/lib/toast";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

type TrackedOrder = {
  id: string;
  title: string;
  amount: number;
  status: "PENDING_PAYMENT" | "PROCESSING_PAYMENT" | "PAID" | "FAILED";
  error?: string;
};

export default function CheckoutPage() {
  const t = useTranslations("Checkout");
  const { items, getTotal, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trackedOrders, setTrackedOrders] = useState<TrackedOrder[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const stopMonitorRef = useRef<(() => void) | null>(null);

  const [shippingAddress, setShippingAddress] = useState("");

  useEffect(() => {
    setMounted(true);
    return () => {
      stopMonitorRef.current?.();
    };
  }, []);

  if (!mounted) return null;

  const allPaid = trackedOrders.length > 0 && trackedOrders.every((o) => o.status === "PAID");

  if (items.length === 0 && trackedOrders.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
        <h1 className="font-serif text-4xl mb-6">{t("unauthorizedTitle")}</h1>
        <Link href="/shop" className="text-accent underline">{t("backToShop")}</Link>
      </div>
    );
  }

  const initiateOrderCheckout = async (orderId: string, existingPopup: Window | null) => {
    stopMonitorRef.current?.();
    setActiveOrderId(orderId);
    setTrackedOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "PROCESSING_PAYMENT", error: undefined } : o))
    );

    const payment = await ShopOrdersService.checkoutOrder(orderId);
    if (payment.status && ["SUCCESS", "SUCCEEDED", "COMPLETED", "PAID"].includes(payment.status.toUpperCase())) {
      try { existingPopup?.close(); } catch { /* ignore */ }
      setActiveOrderId(null);
      setTrackedOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "PAID" } : o))
      );
      setLoading(false);
      toast.success(t("successToast"));
      return;
    }

    const checkoutUrl = payment.checkoutUrl || payment.redirectUrl;
    if (checkoutUrl) {
      stopMonitorRef.current = monitorYowyobCheckout({
        referenceId: orderId,
        sessionId: payment.sessionId || payment.checkoutSessionId,
        checkoutUrl,
        popup: existingPopup,
        onPaid: () => {
          setActiveOrderId(null);
          setLoading(false);
          setTrackedOrders((prev) =>
            prev.map((o) => (o.id === orderId ? { ...o, status: "PAID", error: undefined } : o))
          );
          toast.success(t("successToast"));
        },
        onFailed: (reason) => {
          setActiveOrderId(null);
          setLoading(false);
          setTrackedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, status: "FAILED", error: reason || "Session annulée ou expirée." }
                : o
            )
          );
          toast.error("Le paiement n'a pas abouti. Vous pouvez réessayer.");
        },
        onClosed: () => {
          setActiveOrderId(null);
          setLoading(false);
          setTrackedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId && o.status === "PROCESSING_PAYMENT"
                ? {
                    ...o,
                    status: "PENDING_PAYMENT",
                    error: "Fenêtre YowYob Payment fermée. Cliquez sur « Payer » pour reprendre le règlement.",
                  }
                : o
            )
          );
        },
        onTimeout: () => {
          setActiveOrderId(null);
          setLoading(false);
          setTrackedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, status: "PENDING_PAYMENT", error: "Session expirée (30 min). Relancez le paiement." }
                : o
            )
          );
        },
      });
      return;
    }

    try { existingPopup?.close(); } catch { /* ignore */ }
    setActiveOrderId(null);
    setLoading(false);
    setTrackedOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: "FAILED",
              error: "Impossible d'ouvrir la session YowYob Payment.",
            }
          : o
      )
    );
    toast.error("Impossible d'initier la session de paiement.");
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      toast.error("Veuillez vous connecter pour finaliser votre commande.");
      window.location.href = "/login?redirect=/checkout";
      return;
    }
    if (!shippingAddress.trim()) {
      toast.error(t("addressRequired"));
      return;
    }

    // Ouverture synchrone de la popup (anti-popup-blocker)
    const paymentWindow = openYowyobCheckoutPopup();

    setLoading(true);
    try {
      const created: TrackedOrder[] = [];

      for (const item of items) {
        const artistRef = item.artistSlug || item.artistId;
        const res = await ShopOrdersService.placeOrder(artistRef, {
          productId: item.id,
          quantity: item.quantity,
          shippingAddress,
        });
        if (res.id) {
          created.push({
            id: res.id,
            title: item.title,
            amount: res.totalAmount ?? item.price * item.quantity,
            status: "PENDING_PAYMENT",
          });
        }
      }

      if (created.length === 0) {
        try { paymentWindow?.close(); } catch { /* ignore */ }
        throw new Error("Aucune commande n'a pu être créée.");
      }

      setTrackedOrders(created);
      clearCart();

      await initiateOrderCheckout(created[0].id, paymentWindow);
    } catch (err) {
      try { paymentWindow?.close(); } catch { /* ignore */ }
      setLoading(false);
      toast.error(err, t("errorToast"));
    }
  };

  const handleRetryOrderPayment = async (orderId: string) => {
    const paymentWindow = openYowyobCheckoutPopup();
    setLoading(true);
    try {
      await initiateOrderCheckout(orderId, paymentWindow);
    } catch (err) {
      try { paymentWindow?.close(); } catch { /* ignore */ }
      setLoading(false);
      toast.error(err, t("errorToast"));
    }
  };

  if (trackedOrders.length > 0 && allPaid) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 pt-32 pb-24 text-center reveal">
        <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center mb-8 animate-in zoom-in duration-1000">
          <CheckCircle2 size={48} className="text-green-500" />
        </div>
        <h1 className="font-serif text-5xl md:text-7xl mb-6 tracking-tighter italic">{t("successTitle")}</h1>
        <p className="text-foreground/50 max-w-lg mb-8 font-light text-xl leading-relaxed">
          {t("successDescription")}
        </p>
        <div className="mb-10 space-y-2 text-xs font-mono text-foreground/60">
          {trackedOrders.map((o) => (
            <div key={o.id} className="px-4 py-2 rounded-xl bg-foreground/5">
              Commande #{o.id.slice(0, 8).toUpperCase()} — {formatPrice(o.amount)} — PAYÉE
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-6">
          <Link
            href="/shop/purchases"
            className="px-10 py-4 border border-foreground/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-foreground/5 transition-all"
          >
            {t("trackPurchases")}
          </Link>
          <Link
            href="/shop"
            className="px-10 py-4 bg-accent text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-foreground transition-all shadow-xl"
          >
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    );
  }

  if (trackedOrders.length > 0) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-6 sm:px-12 pt-32 pb-24">
        <h1 className="font-serif text-4xl md:text-5xl mb-4">Finalisation du paiement</h1>
        <p className="text-foreground/60 mb-10 text-sm">
          Vos commandes ont été enregistrées. Réglez chaque commande avec votre portefeuille sur YowYob Payment.
        </p>

        <div className="space-y-4">
          {trackedOrders.map((order) => (
            <div
              key={order.id}
              className="p-6 rounded-3xl border border-foreground/10 bg-background/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="font-serif text-2xl">{order.title}</p>
                <p className="text-xs font-mono text-foreground/40 mt-1">
                  Réf #{order.id.slice(0, 8).toUpperCase()} · {formatPrice(order.amount)}
                </p>
                {order.error && (
                  <p className="mt-2 text-xs text-rose-500 flex items-center gap-1.5">
                    <AlertCircle size={14} /> {order.error}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {order.status === "PAID" ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-bold uppercase tracking-wider">
                    <CheckCircle2 size={14} /> Payée
                  </span>
                ) : order.status === "PROCESSING_PAYMENT" || activeOrderId === order.id ? (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 text-accent text-xs font-bold uppercase tracking-wider">
                    <Loader2 size={14} className="animate-spin" /> En attente sur YowYob Payment…
                  </span>
                ) : (
                  <button
                    onClick={() => handleRetryOrderPayment(order.id)}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white text-xs font-bold uppercase tracking-widest hover:bg-foreground transition-all disabled:opacity-50"
                  >
                    <ExternalLink size={14} />
                    {order.status === "FAILED" ? "Réessayer le paiement" : "Payer via YowYob Payment"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-4">
          <Link
            href="/shop/purchases"
            className="px-6 py-3 rounded-xl border border-foreground/15 text-xs font-bold uppercase tracking-widest hover:border-accent"
          >
            Voir mes achats & factures
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-6 sm:px-12 pt-32 pb-24">
      <div className="flex items-center gap-4 mb-16 reveal">
        <Link href="/cart" className="p-2 rounded-full border border-foreground/10 hover:border-accent hover:text-accent transition-all">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-serif text-5xl md:text-7xl tracking-tighter">{t("title")}</h1>
        <div className="h-[1px] flex-1 bg-foreground/10 mx-4"></div>
      </div>

      {!user && (
        <div className="mb-10 p-6 rounded-2xl border border-accent/30 bg-accent/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-medium">
            Connectez-vous avec votre compte acheteur pour finaliser et payer votre commande.
          </p>
          <Link
            href="/login?redirect=/checkout"
            className="px-6 py-2.5 rounded-full bg-accent text-white text-xs font-bold uppercase tracking-widest"
          >
            Se connecter
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
        {/* Checkout Form */}
        <div className="lg:col-span-7 space-y-12">
          <div className="space-y-8 reveal">
            <div className="flex items-center gap-4 text-accent">
              <MapPin size={24} />
              <h2 className="font-serif text-3xl italic">{t("shippingAddress")}</h2>
            </div>
            <textarea
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder={t("addressPlaceholder")}
              className="w-full bg-foreground/[0.02] border border-foreground/10 rounded-3xl p-8 min-h-[150px] outline-none focus:border-accent transition-all font-light text-lg"
              required
            />
          </div>

          <div className="space-y-6 reveal" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-4 text-accent">
              <Wallet size={24} />
              <h2 className="font-serif text-3xl italic">Règlement sécurisé — YowYob Payment</h2>
            </div>

            <div className="p-6 rounded-3xl border border-accent/25 bg-accent/5 space-y-3">
              <div className="flex items-center gap-3">
                <Wallet size={20} className="text-accent" />
                <p className="text-sm font-bold">Portefeuille YowYob (SSO)</p>
              </div>
              <p className="text-xs text-foreground/65 leading-relaxed">
                En confirmant votre commande, la caisse sécurisée <strong>YowYob Payment</strong> s&apos;ouvre pour régler
                directement avec votre portefeuille personnel ou celui de votre organisation (code de validation par
                e-mail/SMS). Si votre solde est insuffisant, vous pourrez le recharger par Mobile Money directement
                depuis la fenêtre de paiement.
              </p>
              <p className="text-[11px] uppercase tracking-widest text-foreground/45 font-bold">
                Montant transféré directement à l&apos;organisation de l&apos;artiste · Session valable 30 min · XAF
              </p>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="glass-elegant border border-foreground/10 p-10 rounded-[2.5rem] reveal" style={{ animationDelay: "200ms" }}>
            <h2 className="font-serif text-3xl mb-10 tracking-tight">{t("order")}</h2>

            <div className="space-y-6 mb-10 max-h-[300px] overflow-y-auto pr-4 custom-scrollbar">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden border border-foreground/5 bg-foreground/5 shrink-0">
                    <img src={item.imageUrl} alt={item.title} className="object-cover w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium truncate">{item.title}</h4>
                    <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">
                      {item.quantity} x {formatPrice(item.price)}
                    </p>
                  </div>
                  <span className="text-sm font-bold">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-6 pt-10 border-t border-foreground/10 mb-10">
              <div className="flex justify-between items-end">
                <span className="font-serif text-xl italic text-foreground/60">{t("totalDue")}</span>
                <span className="font-display text-4xl font-black text-accent tracking-tighter">
                  {formatPrice(getTotal())}
                </span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={loading || !user}
              className="w-full flex items-center justify-center gap-4 py-6 bg-ink text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.4em] shadow-2xl hover:bg-accent transition-all hover:translate-y-[-2px] disabled:opacity-50"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : (
                <>
                  <Wallet size={18} />
                  {t("confirm")}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
