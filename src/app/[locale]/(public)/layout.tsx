import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AtelierFab from "@/components/layout/AtelierFab";
import CookieConsent from "@/components/ui/CookieConsent";

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <Navbar />
            <AtelierFab />
            <CookieConsent />
            <main className="min-h-screen relative z-10 pt-20">
                {children}
            </main>
            <Footer />
        </>
    );
}
