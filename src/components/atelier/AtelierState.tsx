'use client'

export function AtelierLoading({ label = "Chargement de l'Atelier..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      <p className="text-muted-foreground animate-pulse text-sm">{label}</p>
    </div>
  )
}

export function AtelierError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center">
      <p className="text-sm text-muted-foreground">
        {"Impossible de joindre le serveur pour charger l'atelier. Vérifiez votre connexion puis réessayez."}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 bg-accent text-accent-foreground text-xs font-bold rounded-lg hover:bg-accent/90 transition-colors cursor-pointer"
        >
          Réessayer
        </button>
      )}
    </div>
  )
}
