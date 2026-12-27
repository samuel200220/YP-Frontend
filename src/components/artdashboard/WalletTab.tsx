'use client'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { WalletPayoutService } from '@/lib/services/WalletPayoutService'
import { PaymentsService } from '@/lib/services/PaymentsService'
import { SubscriptionsService } from '@/lib/services/SubscriptionsService'
import { monitorYowyobCheckout, openYowyobCheckoutPopup } from '@/lib/yowyobCheckout'
import { formatPrice } from '@/lib/utils'
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  ChevronRight,
  Crown,
  Receipt,
  Calendar,
  Coins
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { Skeleton } from '@/components/ui/Skeleton'
import { useLocale, useTranslations } from 'next-intl'

export default function WalletTab() {
  const queryClient = useQueryClient()
  const locale = useLocale()
  const t = useTranslations('Dashboard')

  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false)
  const [challengeData, setChallengeData] = useState<{ challengeToken: string; amount: number; codePreview?: string } | null>(null)
  const [challengeCode, setChallengeCode] = useState('')

  // Settings form state
  const [payoutPhone, setPayoutPhone] = useState('')
  const [payoutNetwork, setPayoutNetwork] = useState('ORANGE')

  // Subscription upgrade state
  const [upgradePlan, setUpgradePlan] = useState<'PRO' | 'ELITE' | null>(null)
  const [isUpgrading, setIsUpgrading] = useState(false)

  const { data: balance, isLoading: isBalanceLoading } = useQuery({
    queryKey: ['wallet-balance'],
    queryFn: () => WalletPayoutService.getBalance(),
  })

  const { data: summary } = useQuery({
    queryKey: ['wallet-summary'],
    queryFn: () => WalletPayoutService.getSummary(),
  })

  const { data: transactions, isLoading: isTransactionsLoading } = useQuery({
    queryKey: ['wallet-transactions'],
    queryFn: () => WalletPayoutService.getTransactionHistory(),
  })

  const { data: receivedPayments, isLoading: isPaymentsLoading } = useQuery({
    queryKey: ['artist-received-payments'],
    queryFn: () => PaymentsService.getReceivedPayments(),
  })

  const { data: withdrawalAvailability } = useQuery({
    queryKey: ['wallet-withdrawal-availability'],
    queryFn: () => WalletPayoutService.getWithdrawalAvailability(),
  })

  const { data: myPlan } = useQuery({
    queryKey: ['artist-subscription'],
    queryFn: () => SubscriptionsService.getMyPlan(),
  })

  const { data: plans } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => SubscriptionsService.getPlans(),
  })

  useEffect(() => {
    if (summary?.payoutPhone && !payoutPhone) setPayoutPhone(summary.payoutPhone)
    if (summary?.payoutNetwork) setPayoutNetwork(summary.payoutNetwork)
  }, [summary, payoutPhone])

  const normalizePhone = (raw: string): string => {
    const digits = raw.replace(/\D/g, '')
    return digits.length === 9 && digits.startsWith('6') ? `237${digits}` : digits
  }

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseFloat(withdrawAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error(t('invalidAmount'))
      return
    }
    if (amount > (balance?.balance || 0)) {
      toast.error(t('insufficientBalance'))
      return
    }

    setIsWithdrawing(true)
    try {
      if (withdrawalAvailability && !withdrawalAvailability.available) {
        toast.error('Le retrait Mobile Money est temporairement indisponible côté Kernel Core.')
        return
      }

      if (!challengeData) {
        const challenge = await WalletPayoutService.requestWithdrawalChallenge(amount, payoutPhone || undefined)
        if (challenge.codePreview) {
          await WalletPayoutService.requestPayout(amount, payoutPhone || undefined, 'MOBILE_MONEY', challenge.challengeToken, challenge.codePreview)
          toast.success(t('payoutRequested'))
          setWithdrawAmount('')
          queryClient.invalidateQueries({ queryKey: ['wallet-balance'] })
          queryClient.invalidateQueries({ queryKey: ['wallet-summary'] })
          queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] })
        } else {
          setChallengeData({ challengeToken: challenge.challengeToken, amount })
          toast.success('Code de confirmation envoyé.')
        }
        return
      }

      await WalletPayoutService.requestPayout(
        challengeData.amount,
        payoutPhone || undefined,
        'MOBILE_MONEY',
        challengeData.challengeToken,
        challengeCode
      )
      toast.success(t('payoutRequested'))
      setWithdrawAmount('')
      setChallengeData(null)
      setChallengeCode('')
      queryClient.invalidateQueries({ queryKey: ['wallet-balance'] })
      queryClient.invalidateQueries({ queryKey: ['wallet-summary'] })
      queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] })
    } catch (err) {
      toast.error(err, t('payoutError'))
    } finally {
      setIsWithdrawing(false)
    }
  }

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payoutPhone) {
      toast.error(t('phoneRequired'))
      return
    }

    setIsUpdatingSettings(true)
    try {
      await WalletPayoutService.updatePayoutSettings(payoutPhone, payoutNetwork)
      toast.success(t('payoutSettingsUpdated'))
      queryClient.invalidateQueries({ queryKey: ['wallet-summary'] })
    } catch (err) {
      toast.error(err, t('settingsUpdateError'))
    } finally {
      setIsUpdatingSettings(false)
    }
  }

  const handleUpgradeSubscription = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!upgradePlan) return

    const selectedPlan = upgradePlan
    const paymentWindow = openYowyobCheckoutPopup()
    setIsUpgrading(true)
    try {
      const res = await SubscriptionsService.checkoutUpgrade(selectedPlan)
      const referenceId = res.referenceId
      const checkoutUrl = res.checkoutUrl || res.redirectUrl
      if (checkoutUrl && referenceId) {
        setUpgradePlan(null)
        monitorYowyobCheckout({
          referenceId,
          sessionId: res.sessionId || res.checkoutSessionId,
          checkoutUrl,
          popup: paymentWindow,
          onPaid: () => {
            toast.success(`Forfait ${selectedPlan} activé avec succès !`)
            queryClient.invalidateQueries({ queryKey: ['artist-subscription'] })
          },
          onFailed: (reason) => {
            toast.error(reason ? `Paiement non abouti (${reason}).` : "Le paiement de l'abonnement a échoué.")
          },
        })
      } else {
        try { paymentWindow?.close() } catch { /* ignore */ }
        toast.error("Impossible d'ouvrir la session YowYob Payment.")
      }
    } catch (err) {
      try { paymentWindow?.close() } catch { /* ignore */ }
      toast.error(err, "Erreur lors du changement de forfait")
    } finally {
      setIsUpgrading(false)
    }
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* ── KPI Financial Summary Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-elegant p-6 rounded-[2rem] border border-foreground/5 shadow-sm relative overflow-hidden">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-foreground/40 mb-3">{t("availableBalance")}</p>
          {isBalanceLoading ? (
            <Skeleton className="h-10 w-3/4" />
          ) : (
            <h2 className="font-serif text-3xl font-light tracking-tighter text-accent">
              {formatPrice(balance?.balance || 0)}
            </h2>
          )}
          {balance?.blockchainWalletId && (
            <div className="mt-3 pt-3 border-t border-foreground/10 flex items-center justify-between text-[9px] uppercase tracking-wider text-emerald-600">
              <span>Ledger: {balance.blockchainFingerprint ? `${balance.blockchainFingerprint.substring(0, 8)}…` : 'Actif'}</span>
              <CheckCircle2 size={12} />
            </div>
          )}
        </div>

        <div className="glass-elegant p-6 rounded-[2rem] border border-foreground/5 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-foreground/40 mb-3">Revenus totaux (Net)</p>
          <h2 className="font-serif text-3xl font-light tracking-tighter text-emerald-600">
            {formatPrice(summary?.totalRevenue || 0)}
          </h2>
          <p className="text-[10px] text-foreground/40 mt-3 flex items-center gap-1">
            <Coins size={12} /> Cumul depuis ouverture
          </p>
        </div>

        <div className="glass-elegant p-6 rounded-[2rem] border border-foreground/5 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-foreground/40 mb-3">Ventes du mois</p>
          <h2 className="font-serif text-3xl font-light tracking-tighter">
            {formatPrice(summary?.monthlyRevenue || 0)}
          </h2>
          <p className="text-[10px] text-foreground/40 mt-3 flex items-center gap-1">
            <Calendar size={12} /> Mois en cours
          </p>
        </div>

        <div className="glass-elegant p-6 rounded-[2rem] border border-foreground/5 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-foreground/40 mb-3">Forfait Actif</p>
          <h2 className="font-serif text-3xl font-light tracking-tighter text-accent flex items-center gap-2">
            <Crown size={22} /> {myPlan?.plan || 'FREE'}
          </h2>
          <p className="text-[10px] text-foreground/40 mt-3">
            Commission: {myPlan?.plan === 'ELITE' ? '5%' : myPlan?.plan === 'PRO' ? '10%' : '15%'}
          </p>
        </div>
      </div>

      {/* ── Withdrawal Box ── */}
      <div className="glass-elegant p-8 rounded-[2.5rem] border border-foreground/5 shadow-sm">
        <div className="flex flex-col md:flex-row gap-8 items-center">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-3">
              <h3 className="font-serif text-2xl italic">{t("requestWithdrawal")}</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                withdrawalAvailability?.available
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-amber-500/10 text-amber-600'
              }`}>
                {withdrawalAvailability?.available ? 'Décaissement Kernel actif' : 'Décaissement Kernel en attente'}
              </span>
            </div>
            <p className="text-xs text-foreground/50 font-light leading-relaxed">
              {t("withdrawalNotice")}
            </p>
          </div>
          <form onSubmit={handleWithdraw} className="w-full md:w-auto flex flex-wrap gap-3">
            <div className="relative">
              <input
                type="number"
                placeholder={t("amountPlaceholder")}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="bg-foreground/[0.03] border border-foreground/10 rounded-2xl px-6 py-4 text-sm font-bold w-full md:w-40 outline-none focus:border-accent transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-foreground/20">XAF</span>
            </div>
            {challengeData && (
              <input
                type="text"
                placeholder="Code OTP"
                value={challengeCode}
                onChange={(e) => setChallengeCode(e.target.value)}
                className="bg-foreground/[0.03] border border-accent rounded-2xl px-4 py-4 text-sm font-bold w-32 outline-none"
              />
            )}
            <button
              type="submit"
              disabled={isWithdrawing || !balance?.balance}
              className="bg-foreground text-background px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-accent hover:text-white transition-all disabled:opacity-30 flex items-center gap-2"
            >
              {isWithdrawing ? <Loader2 size={14} className="animate-spin" /> : <ArrowUpRight size={14} />}
              {challengeData ? 'Confirmer retrait' : t("withdraw")}
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* ── Transactions History & Received Payments ── */}
        <div className="lg:col-span-2 space-y-10">
          {/* Wallet Transactions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-serif text-2xl">{t("transactionHistory")}</h3>
              <span className="text-[10px] uppercase tracking-widest font-black text-foreground/20">{t("financialFlow")}</span>
            </div>

            <div className="space-y-3">
              {isTransactionsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-20 glass-elegant rounded-3xl p-4 flex items-center gap-4">
                    <Skeleton className="w-12 h-12 rounded-2xl" />
                    <div className="flex-1"><Skeleton className="h-4 w-1/3 mb-2" /><Skeleton className="h-3 w-1/4" /></div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))
              ) : !transactions || transactions.length === 0 ? (
                <div className="py-16 text-center glass-elegant rounded-[2.5rem] border-dashed border-2 border-foreground/5">
                  <AlertCircle size={36} className="mx-auto text-foreground/10 mb-3" />
                  <p className="text-sm text-foreground/30 font-light">{t("noTransactions")}</p>
                </div>
              ) : (
                transactions.map((tx) => (
                  <div key={tx.id} className="glass-elegant hover:bg-foreground/[0.02] transition-all rounded-[2rem] p-5 flex flex-col gap-3 border border-foreground/5 group">
                    <div className="flex items-center gap-6 w-full">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        tx.type === 'SALE' ? 'bg-emerald-500/10 text-emerald-600' :
                        tx.type === 'WITHDRAWAL' ? 'bg-amber-500/10 text-amber-600' : 'bg-foreground/5 text-foreground/40'
                      }`}>
                        {tx.type === 'SALE' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold text-sm">{tx.description || (tx.type === 'SALE' ? t('artworkSale') : t('fundWithdrawal'))}</h4>
                          <span className={`font-mono text-sm font-bold ${tx.type === 'SALE' ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {tx.type === 'SALE' ? '+' : ''}{formatPrice(tx.amount || 0)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] text-foreground/30 font-bold uppercase tracking-widest">
                          <span>{tx.createdAt ? new Date(tx.createdAt).toLocaleDateString(locale === 'fr' ? 'fr-FR' : (locale === 'de' ? 'de-DE' : 'en-US'), { day: 'numeric', month: 'long' }) : ''}</span>
                          <span className="w-1 h-1 rounded-full bg-foreground/10"></span>
                          <span>Ref: {tx.id?.slice(0, 8)}</span>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-foreground/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    {tx.blockchainTxHash && (
                      <div className="pt-2.5 border-t border-foreground/5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[9px] font-mono text-foreground/40 bg-foreground/[0.01] px-4 py-2 rounded-xl">
                        <span className="font-bold text-accent">BLOC #{tx.blockchainBlockIndex || '1'}</span>
                        <span className="truncate">HASH: {tx.blockchainTxHash}</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Received Payments */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-serif text-2xl flex items-center gap-2">
                <Receipt size={20} className="text-accent" /> Paiements reçus
              </h3>
              <span className="text-[10px] uppercase tracking-widest font-black text-foreground/30">
                {receivedPayments?.length ?? 0} opérations
              </span>
            </div>

            {isPaymentsLoading ? (
              <Skeleton className="h-24 w-full rounded-3xl" />
            ) : !receivedPayments || receivedPayments.length === 0 ? (
              <div className="py-12 text-center glass-elegant rounded-[2.5rem] border border-foreground/5 text-xs text-foreground/40">
                Aucun paiement reçu pour le moment.
              </div>
            ) : (
              <div className="glass-elegant rounded-[2rem] border border-foreground/5 divide-y divide-foreground/5 overflow-hidden">
                {receivedPayments.map((p) => (
                  <div key={p.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold">
                        {p.referenceType} #{p.referenceId?.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-foreground/40">
                        {p.payerEmail || 'Acheteur'} · {p.provider || 'MYCOOLPAY'} ({p.method || 'MOBILE_MONEY'})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold">{formatPrice(p.amount || 0)}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        p.status === 'SUCCEEDED'
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : p.status === 'FAILED'
                          ? 'bg-rose-500/10 text-rose-500'
                          : 'bg-amber-500/10 text-amber-600'
                      }`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Payout Settings + Subscription Plans ── */}
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <Settings size={20} className="text-accent" />
              <h3 className="font-serif text-2xl">{t("settings")}</h3>
            </div>

            <div className="glass-elegant p-8 rounded-[2.5rem] border border-foreground/5 space-y-6">
              <div className="flex items-center gap-3 text-foreground/40">
                <CreditCard size={18} />
                <span className="text-[10px] uppercase tracking-widest font-black">{t("withdrawalMethod")}</span>
              </div>

              <form onSubmit={handleUpdateSettings} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 px-2">{t("network")}</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['ORANGE', 'MTN'].map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => setPayoutNetwork(net)}
                        className={`py-3 rounded-2xl text-[10px] font-black tracking-widest border transition-all ${
                          payoutNetwork === net
                            ? 'bg-foreground text-background border-foreground'
                            : 'bg-foreground/[0.02] border-foreground/10 text-foreground/40 hover:border-foreground/20'
                        }`}
                      >
                        {net} MONEY
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-foreground/30 px-2">{t("phoneNumber")}</label>
                  <div className="relative">
                    <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/20 w-4 h-4" />
                    <input
                      type="tel"
                      placeholder="6xx xxx xxx"
                      value={payoutPhone}
                      onChange={(e) => setPayoutPhone(e.target.value)}
                      className="w-full bg-foreground/[0.02] border border-foreground/10 rounded-2xl pl-12 pr-6 py-4 text-sm font-bold outline-none focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingSettings}
                  className="w-full bg-foreground/[0.05] hover:bg-accent hover:text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-foreground/5"
                >
                  {isUpdatingSettings ? <Loader2 size={14} className="animate-spin" /> : t('save')}
                </button>
              </form>
            </div>
          </div>

          {/* SaaS Subscriptions */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <Crown size={20} className="text-accent" />
              <h3 className="font-serif text-2xl">Mon Forfait</h3>
            </div>
            <div className="glass-elegant p-6 rounded-[2.5rem] border border-foreground/5 space-y-4">
              {(plans || []).map((plan: any) => {
                const isCurrent = myPlan?.plan === plan.name
                const isPaidPlan = plan.name === 'PRO' || plan.name === 'ELITE'
                return (
                  <div key={plan.name} className={`p-4 rounded-2xl border transition-all ${
                    isCurrent ? 'border-accent bg-accent/5' : 'border-foreground/10'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-serif font-bold text-lg">{plan.name}</span>
                      <span className="font-mono text-xs font-bold text-accent">
                        {plan.price > 0 ? formatPrice(plan.price) + '/mois' : 'Gratuit'}
                      </span>
                    </div>
                    <p className="text-[11px] text-foreground/50 mb-3">
                      {(plan.features || []).join(' · ')}
                    </p>
                    {isCurrent ? (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-accent">
                        Forfait actuel
                      </span>
                    ) : isPaidPlan ? (
                      <button
                        type="button"
                        onClick={() => setUpgradePlan(plan.name)}
                        className="w-full py-2.5 rounded-xl bg-foreground text-background text-[10px] font-bold uppercase tracking-widest hover:bg-accent hover:text-white transition-all"
                      >
                        Passer à {plan.name}
                      </button>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Upgrade Abonnement */}
      {upgradePlan && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUpgradeSubscription} className="w-full max-w-md bg-background border border-foreground/10 rounded-3xl p-8 space-y-6 shadow-2xl">
            <h3 className="font-serif text-2xl">Passer au forfait {upgradePlan}</h3>
            <p className="text-xs text-foreground/60 leading-relaxed">
              Vous allez être redirigé vers la caisse sécurisée <strong>YowYob Payment</strong> pour régler votre abonnement
              mensuel avec votre portefeuille (rechargeable par Mobile Money directement depuis la caisse si nécessaire).
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setUpgradePlan(null)}
                className="flex-1 py-3 rounded-2xl border border-foreground/15 text-xs font-bold uppercase"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isUpgrading}
                className="flex-1 py-3 rounded-2xl bg-accent text-white text-xs font-bold uppercase flex items-center justify-center gap-2"
              >
                {isUpgrading && <Loader2 size={14} className="animate-spin" />}
                Payer via YowYob Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
