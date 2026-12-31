'use client'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import FrameCard from '@/components/artdashboard/FrameCard'
import BagCard from '@/components/artdashboard/BagCard'
import TicketCard from '@/components/artdashboard/TicketCard'
import PostModal from '@/components/artdashboard/PostModal'
import ArtworkPost from '@/components/artdashboard/ArtworkPost'
import { useAuthStore } from '@/store/authStore'
import { useRequireRole } from '@/hooks/useRequireRole'
import { EditProfileModal } from '@/components/dashboard/EditProfileModal'
import { OrganizationSwitcher } from '@/components/dashboard/OrganizationSwitcher'
import { AnimatedBlob } from '@/components/ui/AnimatedBlob'
import { AbstractShapes } from '@/components/ui/AbstractShapes'
import Link from 'next/link'
import { LogOut, User, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from '@/lib/toast'
import Navbar from '@/components/layout/Navbar'
import { Skeleton, SkeletonCircle } from '@/components/ui/Skeleton'
import { Pagination } from '@/components/ui/Pagination'
import { Work, Article } from '@/components/artdashboard/types'
import CreateArtworkModal from '@/components/artdashboard/CreateArtworkModal'
import CreateEventModal from '@/components/artdashboard/CreateEventModal'
import CreateArticleModal from '@/components/artdashboard/CreateArticleModal'
import CreateActuModal from '@/components/artdashboard/CreateActuModal'
import ActuCard from '@/components/artdashboard/ActuCard'
import ConfirmModal from '@/components/ui/ConfirmModal'
import WalletTab from '@/components/artdashboard/WalletTab'
import DashboardSidebar from '@/components/dashboard/DashboardSidebar'
import FicheManager from '@/components/artdashboard/FicheManager'
import ProvisioningStepper from '@/components/artist/ProvisioningStepper'
import { useProvisioningStatus } from '@/hooks/artist/useProvisioning'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArtistsService } from '@/lib/services/ArtistsService'
import { ArtworksService } from '@/lib/services/ArtworksService'
import { ShopOrdersService } from '@/lib/services/ShopOrdersService'
import { EventsService } from '@/lib/services/EventsService'
import { ActuService } from '@/lib/services/ActuService'
import { useLocale, useTranslations } from 'next-intl'

/* ─────────────────────────────────────────────
   STATUS BADGE
 ───────────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const t = useTranslations('Dashboard')
  const map: Record<string, string> = {
    'delivered': 'bg-emerald-50 text-emerald-700',
    'shipped': 'bg-sky-50 text-sky-700',
    'processing': 'bg-amber-50 text-amber-700',
    'pending': 'bg-rose-50 text-rose-700',
  }
  return (
    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full uppercase tracking-wide ${map[status] || 'bg-gray-50 text-gray-700'}`}>
      {t(`status.${status}`)}
    </span>
  )
}

const GRADIENTS = [
  'linear-gradient(135deg,#e8c4a0,#c8804a)',
  'linear-gradient(135deg,#a8c4d0,#5888a8)',
  'linear-gradient(135deg,#d4c4b8,#9a7060)',
  'linear-gradient(135deg,#c8d4a0,#7a9850)',
  'linear-gradient(135deg,#dcc8e0,#9870a8)',
]

/* ── Petits composants inline ── */
type Tab = 'oeuvres' | 'articles' | 'evenements' | 'actu' | 'portefeuille' | 'fiches'
type ModalState = { dataset: (Work | Article)[]; index: number } | null

function PlusIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function CreateBtn({ label, onClick }: { label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-foreground text-background text-xs font-medium hover:bg-accent hover:text-white transition-colors shrink-0 shadow-sm"
    >
      <PlusIcon />{label}
    </button>
  )
}

/**
 * Gate de provisioning : tant que l'artiste n'est pas ACTIVE (nouveau pipeline KSM),
 * on affiche le Stepper (devenir Business Actor → créer l'organisation → attente d'approbations)
 * au lieu du tableau de bord. Composant séparé pour respecter les règles des hooks.
 */
export default function ArtistDashboardPage() {
  const { isReady } = useRequireRole('ROLE_ARTIST', '/login')
  const { data: provisioning, isLoading } = useProvisioningStatus(isReady)

  if (!isReady || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-accent" size={28} />
      </div>
    )
  }

  if (provisioning && String(provisioning.status).toUpperCase() !== 'ACTIVE') {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <ProvisioningStepper onActive={() => window.location.reload()} />
      </div>
    )
  }

  return <ArtistDashboardInner />
}

function ArtistDashboardInner() {
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations('Dashboard')
  const { user, logout, refreshProfile } = useAuthStore()
  const [refreshing, setRefreshing] = useState(false)
  const { isReady } = useRequireRole('ROLE_ARTIST', '/login')
  const displayName = user?.artistName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Artiste'
  const [tab, setTab] = useState<Tab>('oeuvres')
  const [currentPage, setCurrentPage] = useState(1)
  const ITEMS_PER_PAGE = 6

  // Permet d'ouvrir directement un onglet depuis un lien (ex: /artdashboard?tab=fiches&section=roadmaps)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const tabParam = new URLSearchParams(window.location.search).get('tab') as Tab | null
    if (tabParam && ['oeuvres', 'articles', 'evenements', 'actu', 'portefeuille', 'fiches'].includes(tabParam)) {
      setTab(tabParam)
    }
  }, [])


  // Reset pagination on tab change
  useEffect(() => {
    setCurrentPage(1)
  }, [tab])
  const [filter, setFilter] = useState<'tous' | 'vente' | 'vendus'>('tous')
  const [modal, setModal] = useState<ModalState>(null)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isCreateArtworkOpen, setIsCreateArtworkOpen] = useState(false)
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false)
  const [isCreateArticleOpen, setIsCreateArticleOpen] = useState(false)
  const [isCreateActuOpen, setIsCreateActuOpen] = useState(false)
  const [itemToEdit, setItemToEdit] = useState<any>(null)
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    isLoading?: boolean;
    variant?: "danger" | "warning" | "info";
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  const { data: analyticsData, isLoading: isAnalyticsLoading, error: analyticsError } = useQuery({
    queryKey: ['artist-analytics'],
    queryFn: () => ArtistsService.getMyAnalytics(),
    enabled: !!user,
  })

  // 2. Œuvres
  const { data: worksData, isLoading: isArtworksLoading, error: worksError } = useQuery({
    queryKey: ['artist-works', user?.id],
    queryFn: () => ArtworksService.getMyArtworks(),
    enabled: !!user,
  })

  useEffect(() => {
    console.log("DASHBOARD DEBUG ->", { 
      hasUser: !!user, 
      userId: user?.id, 
      userRole: user?.role,
      isArtworksLoading,
      isAnalyticsLoading
    });
    if (analyticsError) console.error("Analytics Error:", analyticsError);
    if (worksError) console.error("Works Error:", worksError);
    if (worksData) console.log("Works Loaded:", worksData.length);
    if (analyticsData) console.log("Analytics Loaded:", analyticsData);
  }, [analyticsError, worksError, worksData, analyticsData, user, isArtworksLoading, isAnalyticsLoading]);

  // 3. Articles (Inventory)
  const { data: articlesData, isLoading: isInventoryLoading } = useQuery({
    queryKey: ['artist-inventory'],
    queryFn: () => ShopOrdersService.getInventory(),
    enabled: !!user && tab === 'articles',
  })

  // 4. Événements
  const { data: eventsData, isLoading: isEventsLoading } = useQuery({
    queryKey: ['artist-events', user?.id],
    queryFn: () => EventsService.getMyEvents(),
    enabled: !!user && tab === 'evenements',
  })

  // 5. Actualités
  const { data: actuData, isLoading: isActuLoading } = useQuery({
    queryKey: ['artist-actu', user?.id],
    queryFn: () => ActuService.getMyActu(),
    enabled: !!user && tab === 'actu',
  })

  const queryClient = useQueryClient();

  const handleEditArtwork = (work: any) => {
    const rawArtwork = worksData?.find(w => w.id === work.id);
    setItemToEdit(rawArtwork);
    setModal(null);
    setIsCreateArtworkOpen(true);
  };

  const handleEditEvent = (evt: any) => {
    setItemToEdit(evt);
    setIsCreateEventOpen(true);
  };

  const handleEditActu = (actu: any) => {
    setItemToEdit(actu);
    setIsCreateActuOpen(true);
  };

  const handleSellArtwork = (work: any) => {
    const rawArtwork = worksData?.find(w => w.id === work.id);
    setItemToEdit(rawArtwork);
    setModal(null);
    setIsCreateArticleOpen(true);
  };

  const handleDeleteArtwork = async (work: any) => {
    setConfirmState({
      isOpen: true,
      title: t("deleteArtworkTitle"),
      message: t("deleteArtworkConfirm", { title: work.title }),
      confirmLabel: t("deleteLabel"),
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, isLoading: true }));
          await ArtworksService.bulkDelete([work.id]);
          toast.success(t("deleteArtworkSuccess"));
          setModal(null);
          queryClient.invalidateQueries({ queryKey: ['artist-works'] });
          setConfirmState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          toast.error(err, "Suppression");
        } finally {
          setConfirmState(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleCancelEvent = async (id: string) => {
    const event = eventsData?.find(e => e.id === id);
    setConfirmState({
      isOpen: true,
      title: t("cancelEventTitle"),
      message: t("cancelEventConfirm", { title: event?.name || '' }),
      confirmLabel: t("cancelEventLabel"),
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, isLoading: true }));
          await EventsService.cancelEvent(id);
          toast.success(t("cancelEventSuccess"));
          queryClient.invalidateQueries({ queryKey: ['artist-events'] });
          setConfirmState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          toast.error(err, "Annulation d'événement");
        } finally {
          setConfirmState(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleDeleteEvent = async (id: string) => {
    const event = eventsData?.find(e => e.id === id);
    setConfirmState({
      isOpen: true,
      title: t("deleteEventTitle"),
      message: t("deleteEventConfirm", { title: event?.name || '' }),
      confirmLabel: t("deleteLabel"),
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, isLoading: true }));
          await EventsService.cancelEvent(id);
          toast.success(t("deleteEventSuccess"));
          queryClient.invalidateQueries({ queryKey: ['artist-events'] });
          setConfirmState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          toast.error(err, "Suppression d'événement");
        } finally {
          setConfirmState(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleDeleteActu = async (actu: any) => {
    setConfirmState({
      isOpen: true,
      title: t("deleteActuTitle"),
      message: t("deleteActuConfirm", { title: actu.title || t("actuUntitled") }),
      confirmLabel: t("deleteLabel"),
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, isLoading: true }));
          await ActuService.deleteActu(actu.id);
          toast.success(t("deleteActuSuccess"));
          queryClient.invalidateQueries({ queryKey: ['artist-actu'] });
          if (user?.slug) {
            queryClient.invalidateQueries({ queryKey: ['artist-public-actu', user.slug] });
          }
          setConfirmState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          toast.error(err, t("actuDeleteError"));
        } finally {
          setConfirmState(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleRemoveArticleFromShop = async (article: Article) => {
    setConfirmState({
      isOpen: true,
      title: t("removeFromShopTitle"),
      message: t("removeFromShopConfirm", { title: article.title }),
      confirmLabel: t("removeFromShopLabel"),
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmState(prev => ({ ...prev, isLoading: true }));
          await ArtworksService.updateStatus(article.artworkId, 'PUBLISHED');
          toast.success(t("removeFromShopSuccess"));
          queryClient.invalidateQueries({ queryKey: ['artist-articles'] });
          queryClient.invalidateQueries({ queryKey: ['artist-works'] });
          setConfirmState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          toast.error(err, "Retrait d'article");
        } finally {
          setConfirmState(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleChangeStatus = async (id: string, newStatus: string) => {
    try {
      await ArtworksService.updateStatus(id, newStatus as any);
      toast.success(t("statusUpdated"));
      queryClient.invalidateQueries({ queryKey: ['artist-works'] });
    } catch (err) {
      toast.error(err, "Mise à jour du statut");
    }
  };

  const WORKS: Work[] = (worksData || []).map((w, index) => ({
    id: w.id!,
    title: w.title!,
    type: w.videoUrls && w.videoUrls.length > 0 ? 'video' : 'image',
    bg: GRADIENTS[index % GRADIENTS.length],
    likes: w.likeCount || 0,
    comments: 0,
    shares: 0,
    date: new Date(w.publishedAt || w.createdAt!).toLocaleDateString(locale === 'fr' ? 'fr-FR' : (locale === 'de' ? 'de-DE' : 'en-US'), { day: 'numeric', month: 'long', year: 'numeric' }),
    desc: w.description || '',
    tags: w.tags || [],
    status: w.status,
    imageUrls: w.imageUrls || [],
    videoUrls: w.videoUrls || [],
  }))

  const ARTICLES: Article[] = (articlesData || []).map((p, index) => ({
    id: p.id!,
    title: p.name!,
    type: 'Article',
    price: `${p.price?.toLocaleString()} FCFA`,
    sold: !p.active || p.stockQuantity === 0,
    bg: GRADIENTS[(index + 2) % GRADIENTS.length],
    handleColor: '#7a5030',
    likes: 0,
    comments: 0,
    shares: 0,
    date: '',
    desc: p.description || '',
    tags: [],
    imageUrl: worksData?.find(w => w.id === p.artworkId)?.imageUrls?.[0],
    artworkId: p.artworkId!,
  }))

  const filtered = filter === 'vente' ? ARTICLES.filter(a => !a.sold)
    : filter === 'vendus' ? ARTICLES.filter(a => a.sold)
      : ARTICLES

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'oeuvres', label: t('artworks'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" /><rect x="6" y="6" width="12" height="12" rx="1" /></svg> },
    { id: 'articles', label: t('articles'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg> },
    { id: 'evenements', label: t('events'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><path d="M2 9a2 2 0 0 1 0-4V3h20v2a2 2 0 0 1 0 4v2a2 2 0 0 1 0 4v2H2v-2a2 2 0 0 1 0-4V9z" /></svg> },
    { id: 'actu', label: t('actu'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" /><path d="M3 9h18" /><path d="M9 21V9" /></svg> },
    { id: 'portefeuille', label: t('wallet'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" /><path d="M4 6v12c0 1.1.9 2 2 2h14v-4" /><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z" /></svg> },
    { id: 'fiches', label: t('sheets'), icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24"><path d="M9 2H5a2 2 0 0 0-2 2v4m18-4h-4m4 0v18H5V8m0 0H2" /></svg> },
  ]

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // Tant que le super admin n'a pas verifie le compte, le tableau de bord reste ferme.
  const showPendingScreen = user?.canAccessDashboard === false;

  if (showPendingScreen) {
    const handleRefresh = async () => {
      setRefreshing(true)
      try {
        await refreshProfile()
        toast.success("Profil synchronisé avec succès.")
      } catch (err) {
        toast.error("Échec de la synchronisation.")
      } finally {
        setRefreshing(false)
      }
    }

    return (
      <div className="min-h-screen bg-background text-foreground antialiased font-sans canvas-texture canvas-grain relative flex flex-col justify-between selection:bg-accent/30">
        {/* Ambient background */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden mix-blend-multiply dark:mix-blend-screen opacity-70">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(194,109,92,0.15),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(212,136,120,0.2),transparent_60%)]"></div>
          <AnimatedBlob className="top-[-10%] left-[-15%] w-[60vw] h-[60vw] blur-3xl opacity-20" color="accent" />
          <AnimatedBlob className="bottom-[10%] right-[-5%] w-[45vw] h-[45vw] blur-3xl opacity-30" color="slate" />
          <AbstractShapes />
        </div>

        {/* Header */}
        <header className="relative z-10 border-b border-foreground/10 bg-background/40 backdrop-blur-md">
          <div className="max-w-[1200px] mx-auto px-6 h-20 flex items-center justify-between">
            <span className="font-serif text-2xl font-semibold tracking-tight text-foreground">
              Yow<span className="text-accent italic font-normal">Painter</span>
            </span>
            <button
              onClick={() => logout()}
              className="flex items-center gap-2 px-4 py-2 border border-foreground/10 rounded-full text-xs uppercase tracking-widest font-bold hover:border-accent hover:text-white hover:bg-accent transition-all"
            >
              <LogOut size={14} />
              Déconnexion
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="relative z-10 flex-grow flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-background/40 backdrop-blur-xl border border-foreground/10 p-8 md:p-12 shadow-2xl relative rounded-2xl text-center">
            {/* Subtle art elements */}
            <div className="absolute top-4 right-4 w-12 h-12 text-accent/10 pointer-events-none">
              <svg viewBox="0 0 100 100" fill="currentColor"><path d="M0 100 L100 0 L100 100 Z" /></svg>
            </div>

            <div className="flex justify-center mb-8">
              <div className="relative">
                <div className="absolute -inset-1 rounded-full bg-accent/20 blur-md animate-pulse"></div>
                <div className="relative bg-background border border-accent/20 text-accent p-6 rounded-full shadow-inner flex items-center justify-center">
                  {refreshing ? (
                    <Loader2 className="w-12 h-12 stroke-[1.5] animate-spin" />
                  ) : (
                    <Loader2 className="w-12 h-12 stroke-[1.5] text-accent/80" />
                  )}
                </div>
              </div>
            </div>

            <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight mb-4 text-foreground">
              Compte en cours de vérification
            </h1>

            <p className="text-foreground/70 font-light leading-relaxed mb-8">
              Votre compte peintre a bien été créé. Un administrateur doit vérifier votre dossier avant que vous puissiez publier quoi que ce soit.
            </p>

            <div className="space-y-4">
              <button
                disabled={refreshing}
                onClick={handleRefresh}
                className="w-full bg-foreground text-background py-4 px-8 text-xs uppercase tracking-[0.3em] font-bold hover:bg-accent hover:text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2 rounded-xl"
              >
                {refreshing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                )}
                Actualiser le statut
              </button>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="relative z-10 py-6 border-t border-foreground/5 text-center text-[10px] text-foreground/30 uppercase tracking-[0.2em] font-mono">
          © 2026 YowPainter. Art Without Walls.
        </footer>
      </div>
    )
  }



  return (
    <div className="min-h-screen bg-background text-foreground antialiased font-sans canvas-texture canvas-grain relative selection:bg-accent/30">
      {/* ── Ambient Backgrounds artistiques ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden mix-blend-multiply dark:mix-blend-screen opacity-70">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(194,109,92,0.15),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(212,136,120,0.2),transparent_60%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(30,28,26,0.08),transparent_50%)] dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(245,244,240,0.05),transparent_50%)]"></div>

        {/* Formes Abstraites (Art) */}
        <AnimatedBlob className="top-[-10%] left-[-15%] w-[60vw] h-[60vw] blur-3xl opacity-20" color="accent" />
        <AnimatedBlob className="bottom-[10%] right-[-5%] w-[45vw] h-[45vw] blur-3xl opacity-30" color="slate" />
        <AnimatedBlob className="top-[30%] left-[20%] w-[35vw] h-[35vw] blur-2xl opacity-10" color="accent" />
        <AnimatedBlob className="bottom-[30%] left-[-10%] w-[25vw] h-[25vw] blur-xl opacity-15" color="slate" />
        <AbstractShapes />
      </div>

      {/* ── Topbar Harmonisée ── */}
      <Navbar />

      {/* ── Profil Harmonisé ── */}
      <div className="bg-background/60 backdrop-blur-md border-b border-foreground/10 relative z-10 pt-[88px]">
        <div className="h-[280px] w-full relative border-b border-foreground/10 shadow-inner">
          <Image src="/images/african-art-v2.png" alt="Cover art" fill className="object-cover opacity-90 dark:opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent opacity-90"></div>
        </div>
        <div className="max-w-[1200px] mx-auto px-4 md:px-12 pb-8 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 -mt-[70px] relative z-10">

            {/* Left Side: Avatar + Info */}
            <div className="flex flex-col md:flex-row items-start md:items-end gap-6 md:gap-8">
              <div className="w-[130px] h-[130px] md:w-[150px] md:h-[150px] rounded-full bg-background border-[6px] border-background flex items-center justify-center font-serif text-4xl font-semibold text-accent shadow-xl overflow-hidden shrink-0">
                {!user ? (
                  <SkeletonCircle className="w-full h-full" />
                ) : user?.profilePictureUrl ? (
                  <Image src={user.profilePictureUrl} alt="Avatar" width={150} height={150} className="object-cover w-full h-full" />
                ) : (
                  <span className="flex items-center justify-center w-full h-full bg-foreground/5 text-foreground/40"><User size={48} /></span>
                )}
              </div>

              <div className="pb-2 flex flex-col gap-2">
                <div className="flex items-center gap-4">
                  <h1 className="font-serif text-4xl md:text-5xl font-semibold leading-none tracking-tight">{displayName}</h1>

                </div>
                <div className="text-sm text-foreground/50 font-mono tracking-tight">@{user?.email?.split('@')[0] || 'artiste'}</div>
                {user?.organizations && user.organizations.length > 0 && (
                  <OrganizationSwitcher
                    organizations={user.organizations}
                    activeOrganizationId={user.organizationId}
                  />
                )}
                <p className="text-sm md:text-base leading-relaxed text-foreground/70 max-w-2xl font-light mt-2 border-l-2 border-accent/30 pl-4">
                  {user?.bio || t("artistDefaultBio")}
                </p>
              </div>
            </div>

            {/* Right Side: Action + Stats */}
            <div className="flex flex-col items-start md:items-end gap-6 pb-2">
              <button
                onClick={() => setIsEditProfileOpen(true)}
                className="flex items-center gap-2 px-6 py-2.5 border border-foreground/20 rounded-full text-xs uppercase tracking-widest font-bold hover:border-accent hover:text-white hover:bg-accent transition-all shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                {t("editProfile")}
              </button>

              <div className="flex gap-8 md:gap-12 bg-foreground/5 px-8 py-5 rounded-3xl border border-foreground/10 backdrop-blur-md shadow-sm">
                {isAnalyticsLoading ? (
                  <>
                    <div className="w-16"><Skeleton className="h-6 w-full mb-2" /><Skeleton className="h-3 w-3/4" /></div>
                    <div className="w-16"><Skeleton className="h-6 w-full mb-2" /><Skeleton className="h-3 w-3/4" /></div>
                    <div className="w-16"><Skeleton className="h-6 w-full mb-2" /><Skeleton className="h-3 w-3/4" /></div>
                  </>
                ) : analyticsData ? (
                  <>
                    <div className="flex flex-col items-center">
                      <div className="font-serif text-3xl md:text-4xl font-semibold leading-none text-accent">{analyticsData.totalLikes || 0}</div>
                      <div className="text-[10px] text-foreground/50 mt-2 uppercase tracking-[0.2em] font-bold">{t("likes")}</div>
                    </div>
                    <div className="w-[1px] bg-foreground/10 self-stretch"></div>
                    <div className="flex flex-col items-center">
                      <div className="font-serif text-3xl md:text-4xl font-semibold leading-none">{analyticsData.totalSales || 0}</div>
                      <div className="text-[10px] text-foreground/50 mt-2 uppercase tracking-[0.2em] font-bold">{t("sales")}</div>
                    </div>
                    <div className="w-[1px] bg-foreground/10 self-stretch"></div>
                    <div className="flex flex-col items-center">
                      <div className="font-serif text-3xl md:text-4xl font-semibold leading-none">{analyticsData.totalArtworks || 0}</div>
                      <div className="text-[10px] text-foreground/50 mt-2 uppercase tracking-[0.2em] font-bold">{t("artworks")}</div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Layout Sidebar + Contenu ── */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 md:px-12 flex flex-col lg:flex-row gap-8 pt-8">
        <DashboardSidebar
          title={t('artistSpace')}
          items={TABS}
          active={tab}
          onSelect={(id) => setTab(id as Tab)}
        />

        {/* ── Contenu ── */}
        <div className="flex-1 min-w-0 pb-16">
          <div className="flex justify-end mb-6 min-h-[2.5rem]">
            {tab === 'oeuvres' && <CreateBtn label={t('newArtwork')} onClick={() => { setItemToEdit(null); setIsCreateArtworkOpen(true); }} />}
            {tab === 'evenements' && <CreateBtn label={t('newEvent')} onClick={() => { setItemToEdit(null); setIsCreateEventOpen(true); }} />}
            {tab === 'actu' && <CreateBtn label={t('newActu')} onClick={() => { setItemToEdit(null); setIsCreateActuOpen(true); }} />}
          </div>
        {tab === 'oeuvres' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {isArtworksLoading ? (
                Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                  <div key={i} className="aspect-square wood-outer p-2.5"><Skeleton className="w-full h-full" /></div>
                ))
              ) : WORKS.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((work, i) => (
                <ArtworkPost 
                  key={work.id} 
                  work={work} 
                  artist={{
                    name: displayName,
                    avatar: user?.profilePictureUrl,
                    username: user?.email?.split('@')[0],
                    slug: user?.slug
                  }}
                  onEdit={() => handleEditArtwork(work)}
                  onSell={() => handleSellArtwork(work)}
                  onChangeStatus={handleChangeStatus}
                  onDelete={() => handleDeleteArtwork(work)}
                  onClick={() => setModal({ dataset: WORKS, index: (currentPage - 1) * ITEMS_PER_PAGE + i })} 
                />
              ))}
            </div>

            {/* Pagination Oeuvres */}
            {WORKS.length > ITEMS_PER_PAGE && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(WORKS.length / ITEMS_PER_PAGE)}
                onPageChange={setCurrentPage}
                className="pt-12"
              />
            )}
          </div>
        )}
        {tab === 'articles' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {isInventoryLoading ? (
                Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-2"><Skeleton className="aspect-square rounded-xl" /><Skeleton className="h-8 w-full rounded-md" /></div>
                ))
              ) : ARTICLES.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((art, i) => (
                <BagCard 
                  key={art.id} 
                  article={art} 
                  onRemove={() => handleRemoveArticleFromShop(art)}
                />
              ))}
            </div>

            {/* Pagination Articles */}
            {ARTICLES.length > ITEMS_PER_PAGE && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(ARTICLES.length / ITEMS_PER_PAGE)}
                onPageChange={setCurrentPage}
                className="pt-12"
              />
            )}
          </div>
        )}
        {tab === 'evenements' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {isEventsLoading ? (
                Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                  <Skeleton key={i} className="h-48 w-full rounded-xl" />
                ))
              ) : (eventsData || []).slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map(evt => (
                <TicketCard
                  key={evt.id}
                  title={evt.name!}
                  subtitle={evt.location!}
                  date={evt.startDateTime ? new Date(evt.startDateTime).toLocaleDateString(locale === 'fr' ? 'fr-FR' : (locale === 'de' ? 'de-DE' : 'en-US'), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                  tickets={`🎟 ${evt.reservedCount || 0} / ${evt.maxCapacity || '∞'} billets`}
                  extra={evt.ticketPrice && evt.ticketPrice > 0 ? `${evt.ticketPrice.toLocaleString()} XAF` : t("free")}
                  status={(() => {
                    const now = new Date()
                    const isFull = evt.maxCapacity && evt.reservedCount != null && evt.reservedCount >= evt.maxCapacity
                    // "Passé" uniquement si la date de FIN est passée (ou à défaut la date de début)
                    const endDate = evt.endDateTime ? new Date(evt.endDateTime) : (evt.startDateTime ? new Date(evt.startDateTime) : null)
                    const isPast = endDate ? endDate < now : false
                    if (isFull && !isPast) return 'full'
                    if (isPast) return 'past'
                    return 'upcoming'
                  })()}
                  posterUrl={evt.posterUrl}
                  onEdit={() => handleEditEvent(evt)}
                  onCancel={() => handleCancelEvent(evt.id!)}
                  onDelete={() => handleDeleteEvent(evt.id!)}
                />
              ))}
            </div>

            {(!isEventsLoading && (!eventsData || eventsData.length === 0)) && (
              <p className="text-center py-12 text-muted text-sm">{t("noEvents")}</p>
            )}

            {/* Pagination Événements */}
            {eventsData && eventsData.length > ITEMS_PER_PAGE && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(eventsData.length / ITEMS_PER_PAGE)}
                onPageChange={setCurrentPage}
                className="pt-12"
              />
            )}
          </div>
        )}
        {tab === 'actu' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {isActuLoading ? (
                Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                  <Skeleton key={i} className="h-48 w-full rounded-xl" />
                ))
              ) : (actuData || []).slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map(actu => (
                <ActuCard
                  key={actu.id}
                  actu={actu}
                  date={
                    actu.publishedAt || actu.createdAt
                      ? new Date(actu.publishedAt || actu.createdAt!).toLocaleDateString(
                          locale === 'fr' ? 'fr-FR' : locale === 'de' ? 'de-DE' : 'en-US',
                          { day: 'numeric', month: 'long', year: 'numeric' }
                        )
                      : 'N/A'
                  }
                  onEdit={() => handleEditActu(actu)}
                  onDelete={() => handleDeleteActu(actu)}
                />
              ))}
            </div>

            {(!isActuLoading && (!actuData || actuData.length === 0)) && (
              <p className="text-center py-12 text-muted text-sm">{t("noActu")}</p>
            )}

            {actuData && actuData.length > ITEMS_PER_PAGE && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(actuData.length / ITEMS_PER_PAGE)}
                onPageChange={setCurrentPage}
                className="pt-12"
              />
            )}
          </div>
        )}
        {tab === 'portefeuille' && <WalletTab />}
        {tab === 'fiches' && (
          <FicheManager />
        )}
        </div>
      </div>

      {/* ── Modal ── */}
      {modal && (
        <PostModal 
          dataset={modal.dataset} 
          initialIndex={modal.index} 
          onClose={() => setModal(null)} 
          onEdit={handleEditArtwork}
          onSell={handleSellArtwork}
          onDelete={handleDeleteArtwork}
          mode="carousel"
        />
      )}
      {/* ── Modal d'Édition Profil ── */}
      {isEditProfileOpen && (
        <EditProfileModal onClose={() => setIsEditProfileOpen(false)} />
      )}

      {/* ── Modals de Création ── */}
      {isCreateArtworkOpen && (
        <CreateArtworkModal 
          onClose={() => { setIsCreateArtworkOpen(false); setItemToEdit(null); }} 
          artworkToEdit={itemToEdit}
        />
      )}
      {isCreateEventOpen && (
        <CreateEventModal 
          onClose={() => { setIsCreateEventOpen(false); setItemToEdit(null); }} 
          eventToEdit={itemToEdit}
        />
      )}
      {isCreateArticleOpen && (
        <CreateArticleModal 
          onClose={() => { setIsCreateArticleOpen(false); setItemToEdit(null); }} 
          artwork={itemToEdit}
        />
      )}
      {isCreateActuOpen && (
        <CreateActuModal
          onClose={() => { setIsCreateActuOpen(false); setItemToEdit(null); }}
          actuToEdit={itemToEdit}
        />
      )}

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        isLoading={confirmState.isLoading}
        variant={confirmState.variant}
      />
    </div>
  )
}
