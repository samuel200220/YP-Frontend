import { PaymentsService } from "@/lib/services/PaymentsService";

const DEFAULT_YOWYOB_PAY_ORIGIN =
  process.env.NEXT_PUBLIC_KERNEL_PAYMENT_ORIGIN || "https://kernel-core-dev.yowyob.com";

export type YowyobCheckoutMonitorOptions = {
  referenceId: string;
  sessionId?: string;
  checkoutUrl: string;
  popup: Window | null;
  onPaid: () => void;
  onFailed: (reason?: string) => void;
  onClosed?: () => void;
  onTimeout?: () => void;
};

/**
 * Ouvre la popup YowYob Payment de manière synchrone (dans le gestionnaire de clic)
 * afin d'éviter le blocage des popups par le navigateur.
 */
export function openYowyobCheckoutPopup(): Window | null {
  if (typeof window === "undefined") return null;
  return window.open("", "yowyob-pay", "width=480,height=760");
}

function resolveCheckoutOrigin(checkoutUrl: string): string {
  try {
    return new URL(checkoutUrl).origin;
  } catch {
    return DEFAULT_YOWYOB_PAY_ORIGIN;
  }
}

/**
 * Ouvre l'URL Caisse Yowyob (popup ou redirection de repli), écoute le postMessage
 * `{ type: "yowyob-checkout", sessionId, status, reference }` et vérifie systématiquement
 * la session côté serveur (GET /api/payment/status/{referenceId} -> Kernel) avant d'annoncer le succès.
 */
export function monitorYowyobCheckout(options: YowyobCheckoutMonitorOptions): () => void {
  const { referenceId, sessionId, checkoutUrl, popup, onPaid, onFailed, onClosed, onTimeout } = options;

  if (popup) {
    popup.location.href = checkoutUrl;
  } else {
    window.location.assign(checkoutUrl);
    return () => {};
  }

  const expectedOrigin = resolveCheckoutOrigin(checkoutUrl);
  let finished = false;
  let attempts = 0;
  const maxAttempts = 600; // 30 minutes (durée d'expiration d'une session Caisse Yowyob)

  const finish = (cb: () => void) => {
    if (finished) return;
    finished = true;
    cleanup();
    try {
      popup?.close();
    } catch {
      /* ignore */
    }
    cb();
  };

  const verifyWithServer = async (): Promise<boolean> => {
    try {
      const res = await PaymentsService.getPaymentStatus(referenceId);
      if (res.status === "SUCCEEDED") {
        finish(onPaid);
        return true;
      }
      if (res.status === "FAILED") {
        finish(() => onFailed(res.failureReason));
        return true;
      }
    } catch {
      // Erreur réseau ponctuelle : on continue le suivi
    }
    return false;
  };

  const handleMessage = (event: MessageEvent) => {
    if (event.origin !== expectedOrigin && event.origin !== DEFAULT_YOWYOB_PAY_ORIGIN) {
      return;
    }
    const data = event.data;
    if (!data || data.type !== "yowyob-checkout") {
      return;
    }
    if (sessionId && data.sessionId && data.sessionId !== sessionId) {
      return;
    }
    // Ne jamais faire confiance au message navigateur : toujours relire la session côté serveur.
    void verifyWithServer();
  };

  window.addEventListener("message", handleMessage);

  const timer = setInterval(async () => {
    if (finished) return;
    attempts += 1;

    const resolved = await verifyWithServer();
    if (resolved || finished) return;

    if (popup && popup.closed && attempts >= 1) {
      // Ultime vérification serveur avant d'arrêter le suivi.
      const finalResolved = await verifyWithServer();
      if (!finalResolved && !finished) {
        finished = true;
        cleanup();
        onClosed?.();
      }
      return;
    }

    if (attempts >= maxAttempts) {
      finished = true;
      cleanup();
      onTimeout?.();
    }
  }, 3000);

  const cleanup = () => {
    window.removeEventListener("message", handleMessage);
    clearInterval(timer);
  };

  return cleanup;
}
