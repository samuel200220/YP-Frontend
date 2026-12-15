'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ShopOrdersService } from '@/lib/services/ShopOrdersService'
import { PaymentsService } from '@/lib/services/PaymentsService'

export type PaymentOutcome = { paid: boolean; redirectUrl?: string; message?: string }

/** Lance le paiement d'une commande puis demande au serveur ce que le prestataire a confirme. */
export async function payOrder(orderId: string, phoneNumber: string): Promise<PaymentOutcome> {
  try {
    const checkout = await ShopOrdersService.checkoutOrder(orderId, phoneNumber)
    for (let attempt = 0; attempt < 3; attempt++) {
      const { status } = await PaymentsService.getPaymentStatus(orderId)
      if (status === 'SUCCEEDED') return { paid: true }
      if (status === 'FAILED') return { paid: false, message: 'Le paiement a échoué.' }
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }
    return { paid: false, redirectUrl: checkout.redirectUrl, message: 'Paiement en attente de confirmation.' }
  } catch (error) {
    const body = (error as { body?: { message?: string } }).body
    return { paid: false, message: body?.message || 'Le paiement n’a pas pu être lancé.' }
  }
}

/** « Payer » une commande restee en attente. */
export default function PayOrderButton({ orderId }: { orderId: string }) {
  const queryClient = useQueryClient()
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<PaymentOutcome>()

  async function pay() {
    setBusy(true)
    const result = await payOrder(orderId, phone.trim())
    setOutcome(result)
    setBusy(false)
    if (result.paid) await queryClient.invalidateQueries({ queryKey: ['buyer-purchases'] })
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Numéro Mobile Money"
        aria-label="Numéro Mobile Money"
        className="rounded-full border border-foreground/15 bg-background px-3 py-2"
      />
      <button
        type="button"
        disabled={busy || !phone.trim()}
        onClick={() => void pay()}
        className="rounded-full bg-accent px-4 py-2 font-bold text-white disabled:opacity-40"
      >
        {busy ? 'Paiement…' : 'Payer'}
      </button>
      {outcome && <span role="status">{outcome.paid ? 'Paiement confirmé.' : outcome.message}</span>}
      {outcome?.redirectUrl && (
        <a href={outcome.redirectUrl} target="_blank" rel="noopener noreferrer" className="underline">Ouvrir la page de paiement</a>
      )}
    </div>
  )
}
