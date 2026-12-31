'use client';

import { useEffect } from 'react';
import { useRouter } from '@/i18n/navigation';
import { getDashboardRoute, useAuthStore } from '@/store/authStore';

export function useRequireRole(allowedRole: string, redirectTo = '/login') {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    useEffect(() => {
        // Au rechargement d'une page, le rendu d'hydratation voit encore une session vide :
        // on lit l'etat courant du store pour ne pas renvoyer un utilisateur connecte.
        const session = useAuthStore.getState();
        if (!session.isAuthenticated) {
            router.replace(redirectTo);
            return;
        }

        if (session.user?.role !== allowedRole) {
            router.replace(getDashboardRoute(session.user?.role));
        }
    }, [isAuthenticated, user?.role, allowedRole, redirectTo, router]);

    return {
        user,
        isReady: isAuthenticated && user?.role === allowedRole,
    };
}
