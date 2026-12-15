"use client";

import { useCartStore } from "@/store/cartStore";
import { formatPrice } from "@/lib/utils";
import { ArrowLeft, CheckCircle2, Loader2, MapPin, Phone, CreditCard } from "lucide-react";
import { useEffect, useState } from "react";
import { ShopOrdersService } from "@/lib/services/ShopOrdersService";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/authStore";
import { payOrder, type PaymentOutcome } from "@/components/shop/PayOrderButton";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function CheckoutPage() {
  const t = useTranslations("Checkout");
  const { items, getTotal, removeItem } = useCartStore();
  const { user, isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [orders, setOrders] = useState<{ id: string; title: string; amount: number; outcome: PaymentOutcome }[]>([]);

  const [shippingAddress, setShippingAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  if (items.length === 0 && !completed) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
        <h1 className="font-serif text-4xl mb-6">{t("unauthorizedTitle")}</h1>
        <Link href="/shop" className="text-accent underline">{t("backToShop")}</Link>
      </div>
    );
  }

  if (!completed && (!isAuthenticated || user?.role !== "ROLE_BUYER")) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 pt-32 pb-24 text-center">
        <p className="font-serif text-3xl">Connectez-vous avec un compte collectionneur pour commander.</p>
        <p className="text-foreground/50">Votre panier ({formatPrice(getTotal())}) est conservé.</p>
        <Link href="/login" className="text-accent underline">Se connecter</Link>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    if (!shippingAddress.trim()) {
      toast.error(t("addressRequired"));
      return;
    }
    if (!phoneNumber.trim()) {
      toast.error(t("phoneRequired"));
      return;
    }

    setLoading(true);
    const done: typeof orders = [];
    try {
      // Une commande par article (chaque boutique est celle d'un peintre).
      for (const item of items) {
        const order = await ShopOrdersService.placeOrder(item.artistId, {
          productId: item.id,
          quantity: item.quantity,
          shippingAddress: shippingAddress.trim(),
        });
        // L'article commande quitte le panier : une nouvelle tentative ne le commande pas deux fois.
        removeItem(item.id);
        const outcome = await payOrder(order.id!, phoneNumber.trim());
        done.push({ id: order.id!, title: `${item.quantity} × ${item.title}`, amount: order.totalAmount ?? item.price * item.quantity, outcome });
      }
    } catch (err) {
      const message = (err as { body?: { message?: string } }).body?.message;
      toast.error(message || t("errorToast"));
    } finally {
      setLoading(false);
      if (done.length > 0) {
        setOrders(done);
        setCompleted(true);
      }
    }
  };

  if (completed) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 pt-32 pb-24 text-center reveal">
        <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center mb-8 animate-in zoom-in duration-1000">
          <CheckCircle2 size={48} className="text-green-500" />
        </div>
        <h1 className="font-serif text-5xl md:text-7xl mb-6 tracking-tighter italic">{t("successTitle")}</h1>
        <p className="text-foreground/50 max-w-lg mb-12 font-light text-xl leading-relaxed">
          {orders.every((o) => o.outcome.paid) ? "Vos paiements sont confirmés." : "Certaines commandes restent à payer depuis « Mes achats »."}
        </p>
        <ul className="mb-10 w-full max-w-lg space-y-2 text-left">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-foreground/10 px-4 py-3 text-sm">
              <span>{order.title}</span>
              <span className="font-black text-accent">{formatPrice(order.amount)}</span>
              <span className={order.outcome.paid ? "text-green-600" : "text-amber-600"}>
                {order.outcome.paid ? "Payée" : order.outcome.message}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-center gap-6">
           <Link 
            href="/amadashboard" 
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

  return (
    <div className="mx-auto w-full max-w-[1400px] px-6 sm:px-12 pt-32 pb-24">
      <div className="flex items-center gap-4 mb-16 reveal">
        <Link href="/cart" className="p-2 rounded-full border border-foreground/10 hover:border-accent hover:text-accent transition-all">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-serif text-5xl md:text-7xl tracking-tighter">{t("title")}</h1>
        <div className="h-[1px] flex-1 bg-foreground/10 mx-4"></div>
      </div>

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

          <div className="space-y-8 reveal" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-4 text-accent">
              <Phone size={24} />
              <h2 className="font-serif text-3xl italic">{t("mobilePayment")}</h2>
            </div>
            <div className="relative">
              <input 
                type="tel" 
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={t("phonePlaceholder")}
                className="w-full bg-foreground/[0.02] border border-foreground/10 rounded-full px-10 py-6 outline-none focus:border-accent transition-all font-bold text-xl tracking-widest"
                required
              />
              <div className="absolute right-6 top-1/2 -translate-y-1/2 flex gap-2">
                <div className="w-10 h-6 bg-yellow-400 rounded-md opacity-40"></div>
                <div className="w-10 h-6 bg-orange-500 rounded-md opacity-40"></div>
              </div>
            </div>
            <p className="text-[11px] text-foreground/40 font-bold uppercase tracking-widest px-4">
              {t("validationMessage")}
            </p>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="glass-elegant border border-foreground/10 p-10 rounded-[2.5rem] reveal" style={{ animationDelay: '200ms' }}>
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
              disabled={loading}
              className="w-full flex items-center justify-center gap-4 py-6 bg-ink text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.4em] shadow-2xl hover:bg-accent transition-all hover:translate-y-[-2px] disabled:opacity-50"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : (
                <>
                  <CreditCard size={18} />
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
