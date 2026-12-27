'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Star, X, Loader2 } from 'lucide-react';
import { AppRatingService } from '@/lib/services/AppRatingService';
import { toast } from '@/lib/toast';

interface Props {
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * Modale de notation de l'application YowPainter : score en étoiles (1..5) +
 * avis optionnel publié comme témoignage. Réservée aux utilisateurs connectés.
 */
export default function RateAppModal({ onClose, onSuccess }: Props) {
  const t = useTranslations('RateApp');
  const [mounted, setMounted] = useState(false);
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'auto'; };
  }, []);

  const submit = async () => {
    if (score < 1) {
      toast.info(t('scoreRequired'));
      return;
    }
    setLoading(true);
    try {
      await AppRatingService.rate(score, feedback.trim() || undefined);
      if (feedback.trim()) {
        await AppRatingService.addTestimonial(feedback.trim());
      }
      toast.success(t('successTitle'), t('successMessage'));
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-foreground/10 bg-background p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          aria-label={t('close')}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-foreground/5 hover:bg-foreground/10 transition-colors"
        >
          <X size={18} />
        </button>

        <h2 className="font-serif text-3xl font-light tracking-tight">{t('modalTitle')}</h2>
        <p className="mt-2 text-sm font-light italic text-foreground/50">{t('modalSubtitle')}</p>

        {/* Étoiles */}
        <div className="mt-8">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-foreground/40">{t('scoreLabel')}</p>
          <div className="flex gap-2" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setScore(n)}
                onMouseEnter={() => setHover(n)}
                aria-label={`${n}/5`}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <Star
                  size={32}
                  className={(hover || score) >= n ? 'fill-accent text-accent' : 'text-foreground/20'}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Avis */}
        <div className="mt-6">
          <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.3em] text-foreground/40">
            {t('feedbackLabel')}
          </label>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={3}
            placeholder={t('feedbackPlaceholder')}
            className="w-full resize-none rounded-xl border border-foreground/10 bg-foreground/5 p-3 text-sm outline-none transition-colors focus:border-accent"
          />
        </div>

        <button
          onClick={submit}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.3em] text-white transition-all hover:bg-foreground disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('submit')}
        </button>
      </div>
    </div>,
    document.body
  );
}
