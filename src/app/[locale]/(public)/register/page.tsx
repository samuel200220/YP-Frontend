"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { AnimatedBlob } from "@/components/ui/AnimatedBlob";
import { useAuthStore, getDashboardRoute } from "@/store/authStore";
import { AuthenticationService } from "@/lib/services/AuthenticationService";
import { RegisterRequest } from "@/lib/models/RegisterRequest";
import { slugify } from "@/lib/utils";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-error-handler";
import { toast } from "@/lib/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function RegisterPage() {
  const router = useRouter();
  const t = useTranslations("Register");
  const register = useAuthStore((state) => state.register);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [role, setRole] = useState<"COLLECTOR" | "ARTIST">("COLLECTOR");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    artistName: "",
    paintingInfo: "",
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAvatar = () => {
    setAvatar(null);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{10,}$/;
    if (!passwordRegex.test(formData.password)) {
      const pwdError = "Le mot de passe doit contenir au moins 10 caractères, 1 majuscule, 1 minuscule, 1 chiffre et 1 symbole.";
      setError(pwdError);
      setLoading(false);
      return;
    }

    try {
      let avatarUrl = "";
      if (avatar) {
        try {
          const res = await AuthenticationService.uploadRegistrationAvatar({ file: avatar });
          avatarUrl = res.imageUrl || "";
        } catch (uploadErr) {
          toast.error(uploadErr, t("uploadTitle"));
          throw new Error(t("uploadError"));
        }
      }

      // Generation of the mandatory slug
      const nameForSlug = role === "ARTIST"
        ? (formData.artistName || `${formData.firstName}-${formData.lastName}`)
        : `${formData.firstName}-${formData.lastName}`;

      const generatedSlug = slugify(nameForSlug) + "-" + Math.random().toString(36).substring(2, 7);

      const registerData: RegisterRequest = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: role === "ARTIST" ? RegisterRequest.role.ROLE_ARTIST : RegisterRequest.role.ROLE_BUYER,
        artistName: role === "ARTIST" ? (formData.artistName || `${formData.firstName} ${formData.lastName}`) : undefined,
        slug: generatedSlug,
        paintingInfo: role === "ARTIST" ? formData.paintingInfo.trim() : undefined,
        imageURL: avatarUrl, // Atomic: image URL sent during registration
      };

      console.log("Attempting registration with:", { ...registerData, password: '***' });

      let authResponse;
      try {
        authResponse = await register(registerData);
      } catch (regErr: any) {
        throw new Error(getApiErrorMessage(regErr));
      }

      if (authResponse.registrationStatus === "PENDING_EMAIL") {
        toast.success(
          t("toastSuccess"),
          t("toastDescriptionVerifyEmail")
        );
        router.push(`/register/success?email=${encodeURIComponent(formData.email)}&role=${authResponse.role}`);
      } else {
        // Final refresh to ensure dashboard has the latest data
        await useAuthStore.getState().refreshProfile();

        toast.success(
          t("toastSuccess"),
          t("toastDescription", { role: role === 'ARTIST' ? t("artistAccount") : t("collectorAccount") })
        );
        router.push(getDashboardRoute(authResponse.role));
      }
    } catch (err: any) {
      const message = err.message || t("fallbackError");
      setError(message);
      toast.error(err, t("toastTitle"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-5rem)] w-full canvas-texture canvas-grain overflow-x-hidden">

      {/* Côté Gauche: Visuel Artistique */}
      <div className="hidden lg:flex relative w-1/2 flex-col p-8 xl:p-12 overflow-hidden bg-accent">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/african-art-v2.png"
            alt={t("artAlt")}
            fill
            sizes="50vw"
            className="object-cover opacity-60 mix-blend-overlay transition-transform duration-[12s] hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-accent via-transparent to-accent/40"></div>
        </div>

        <AnimatedBlob className="top-[-10%] right-[-10%] w-[45vw] h-[45vw]" color="slate" opacity={0.2} />

        <div className="relative z-10 mt-24 xl:mt-32">
          <h2 className="font-serif text-4xl xl:text-6xl font-light leading-[1.1] tracking-tight mb-6 text-white">
            {t("visualTitleStart")} <br />
            <span className="italic font-normal">{t("visualTitleAccent")}</span>
          </h2>
          <p className="text-base xl:text-xl text-white/70 max-w-md font-light leading-relaxed border-l border-white/30 pl-6 py-2">
            {t("visualDescription")}
          </p>
        </div>

        <div className="relative z-10 mt-auto flex justify-between items-end border-t border-white/10 pt-8 gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-white/40">{t("currentStatus")}</span>
            <span className="text-sm font-serif italic text-white/90">
              {role === "COLLECTOR" ? t("collectorStatus") : t("artistStatus")}
            </span>
          </div>
          <p className="text-[10px] uppercase tracking-[0.4em] font-bold text-white/20 shrink-0">© 2024 {t("rights")}</p>
        </div>
      </div>

      {/* Côté Droit: Formulaire d'inscription */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 relative py-12 sm:py-16 lg:py-20 overflow-y-auto">
        <div className="absolute top-0 right-0 w-40 sm:w-64 h-40 sm:h-64 text-accent/5 pointer-events-none -z-10">
          <svg viewBox="0 0 100 100" fill="currentColor"><circle cx="100" cy="0" r="100" /></svg>
        </div>
        <div className="absolute bottom-10 right-10 w-16 sm:w-24 h-16 sm:h-24 border border-accent/20 rounded-full animate-spin-slow pointer-events-none hidden sm:block"></div>

        <div className="w-full max-w-md my-auto">
          <div className="mb-8 sm:mb-12">
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium mb-3 tracking-tight">{t("title")}</h1>
            <p className="text-foreground/50 font-light italic text-sm sm:text-base">{t("subtitle")}</p>
          </div>

          <div className="flex gap-2 sm:gap-4 mb-8 sm:mb-12 p-1 bg-foreground/5 rounded-full">
            <button
              type="button"
              onClick={() => setRole("COLLECTOR")}
              className={`flex-1 py-2.5 sm:py-3 px-3 sm:px-6 rounded-full text-[9px] sm:text-[10px] uppercase tracking-[0.15em] sm:tracking-[0.2em] font-bold transition-all duration-500 ${role === "COLLECTOR" ? "bg-foreground text-background shadow-lg" : "text-foreground/40 hover:text-foreground"}`}
            >
              {t("collector")}
            </button>
            <button
              type="button"
              onClick={() => setRole("ARTIST")}
              className={`flex-1 py-2.5 sm:py-3 px-3 sm:px-6 rounded-full text-[9px] sm:text-[10px] uppercase tracking-[0.15em] sm:tracking-[0.2em] font-bold transition-all duration-500 ${role === "ARTIST" ? "bg-accent text-white shadow-lg" : "text-foreground/40 hover:text-foreground"}`}
            >
              {t("artist")}
            </button>
          </div>

          <form className="space-y-5 sm:space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3 sm:p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[10px] sm:text-xs uppercase tracking-widest font-bold break-words">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              <div className="space-y-2 group">
                <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("firstName")}</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/10 py-3 px-2 sm:px-4 outline-none focus:border-accent transition-all text-base sm:text-lg font-light tracking-tight"
                />
              </div>
              <div className="space-y-2 group">
                <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("lastName")}</label>
                <input
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/10 py-3 px-2 sm:px-4 outline-none focus:border-accent transition-all text-base sm:text-lg font-light tracking-tight"
                />
              </div>
            </div>

            {role === "ARTIST" && (
              <div className="space-y-2 group">
                <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("artistName")}</label>
                <input
                  type="text"
                  required={role === "ARTIST"}
                  value={formData.artistName}
                  onChange={(e) => setFormData({ ...formData, artistName: e.target.value })}
                  placeholder={t("artistNamePlaceholder")}
                  className="w-full bg-transparent border-b border-foreground/10 py-3 px-2 sm:px-4 outline-none focus:border-accent transition-all text-base sm:text-lg font-light tracking-tight placeholder:text-foreground/5"
                />
              </div>
            )}

            {role === "ARTIST" && (
              <div className="space-y-2 group">
                <label htmlFor="paintingInfo" className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("paintingInfo")}</label>
                <textarea
                  id="paintingInfo"
                  required
                  minLength={30}
                  maxLength={2000}
                  rows={4}
                  value={formData.paintingInfo}
                  onChange={(e) => setFormData({ ...formData, paintingInfo: e.target.value })}
                  placeholder={t("paintingInfoPlaceholder")}
                  className="w-full bg-transparent border border-foreground/10 rounded-xl py-3 px-4 outline-none focus:border-accent transition-all text-sm font-light resize-y placeholder:text-foreground/30"
                />
                <p className="text-xs text-foreground/50 px-2 sm:px-4">{t("paintingInfoHint")}</p>
              </div>
            )}

            <div className="space-y-2 group">
              <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("email")}</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t("emailPlaceholder")}
                className="w-full bg-transparent border-b border-foreground/10 py-3 px-2 sm:px-4 outline-none focus:border-accent transition-all text-base sm:text-lg font-light tracking-tight placeholder:text-foreground/5"
              />
            </div>

            <div className="space-y-2 group relative">
              <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/40 group-focus-within:text-accent transition-colors px-2 sm:px-4">{t("password")}</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full bg-transparent border-b border-foreground/10 py-3 px-2 sm:px-4 pr-12 outline-none focus:border-accent transition-all text-base sm:text-lg font-light tracking-tight placeholder:text-foreground/5"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 text-foreground/20 hover:text-accent transition-all"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="text-[10px] text-foreground/40 px-4 pt-1">
                Min. 10 caractères, 1 majuscule, 1 minuscule, 1 chiffre, 1 symbole.
              </p>
            </div>

            <div className="pt-6 sm:pt-8">
              <button
                disabled={loading}
                className={`w-full py-4 sm:py-5 px-4 sm:px-8 text-[10px] sm:text-xs uppercase tracking-[0.25em] sm:tracking-[0.4em] font-bold text-white transition-all duration-500 shadow-xl group flex items-center justify-center gap-3 sm:gap-4 disabled:opacity-50 disabled:cursor-not-allowed ${role === 'COLLECTOR' ? 'bg-foreground hover:bg-black' : 'bg-accent hover:opacity-90'}`}
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <>
                    {t("submit")}
                    <span className="text-xl transition-transform group-hover:translate-x-2">&rarr;</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-8 sm:mt-12 text-center">
            <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.15em] sm:tracking-[0.2em] font-medium text-foreground/30 mb-6 sm:mb-8 leading-relaxed">
              {t("termsPrefix")} <Link href="#" className="underline">{t("terms")}</Link>{t("termsSuffix")}
            </p>
            <p className="text-foreground/40 font-light italic text-sm sm:text-base">
              {t("alreadyAccount")}{" "}
              <Link href="/login" className="text-accent font-bold not-italic hover:underline inline-block mt-1 sm:mt-0 sm:ml-2">
                {t("login")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
