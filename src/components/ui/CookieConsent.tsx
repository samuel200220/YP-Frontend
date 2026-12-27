"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Cookie, ShieldCheck, X } from "lucide-react";

export default function CookieConsent() {
  const t = useTranslations("CookieConsent");
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("yowpainter_cookie_consent");
    if (!consent) {
      // Delay slightly for smooth page entry
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = (type: "all" | "essential") => {
    localStorage.setItem("yowpainter_cookie_consent", JSON.stringify({
      choice: type,
      timestamp: new Date().toISOString(),
    }));
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 left-6 sm:left-auto sm:max-w-md z-50 p-6 rounded-2xl bg-background/90 backdrop-blur-xl border border-foreground/10 shadow-2xl transition-all duration-500 animate-in fade-in slide-in-from-bottom-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-accent/10 text-accent">
            <Cookie className="w-5 h-5" />
          </div>
          <h3 className="font-serif text-lg font-medium">{t("title")}</h3>
        </div>
        <button 
          onClick={() => handleAccept("essential")}
          className="text-foreground/40 hover:text-foreground p-1 transition-colors"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-foreground/70 leading-relaxed font-light mb-5">
        {t("description")}
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-2.5">
        <button
          onClick={() => handleAccept("all")}
          className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-md"
        >
          {t("acceptAll")}
        </button>
        
        <button
          onClick={() => handleAccept("essential")}
          className="w-full sm:flex-1 py-2.5 px-4 rounded-xl border border-foreground/15 text-foreground/80 hover:bg-foreground/5 text-xs font-medium transition-all"
        >
          {t("acceptEssential")}
        </button>
      </div>

      <div className="mt-3 text-center">
        <Link 
          href="/cookies"
          className="text-[11px] text-foreground/50 hover:text-accent underline transition-colors"
        >
          {t("learnMore")} →
        </Link>
      </div>
    </div>
  );
}
