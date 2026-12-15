import type { CancelablePromise } from '@/lib/core/CancelablePromise';
import { OpenAPI } from '@/lib/core/OpenAPI';
import { request as __request } from '@/lib/core/request';
import type {
    PendingArtist,
    RegisteredArtist,
    ApproveArtistRequest,
    ApproveArtistMfaRequest,
    ApproveArtistMfaResponse,
} from '@/types/admin';

export class AdminArtistService {
    public static getPendingArtists(): CancelablePromise<Array<PendingArtist>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/admin/artists/pending',
        });
    }

    public static approveArtist(
        id: string,
        request?: ApproveArtistRequest | null,
    ): CancelablePromise<ApproveArtistMfaResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/artists/{id}/approve',
            path: { id },
            body: request,
        });
    }

    public static confirmApproveArtist(
        id: string,
        request: ApproveArtistMfaRequest,
    ): CancelablePromise<ApproveArtistMfaResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/artists/{id}/approve/confirm',
            path: { id },
            body: request,
        });
    }

    /** Peintres enregistres, quel que soit leur statut (demande, actif, refuse). */
    public static getAllArtists(): CancelablePromise<Array<RegisteredArtist>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/admin/tenants',
        });
    }

    public static rejectArtist(id: string, reason?: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/artists/{id}/reject',
            path: { id },
            body: reason ? { reason } : undefined,
        });
    }

    /** Suppression definitive : compte, fiches, roadmaps, portefeuille et espace d'oeuvres. */
    public static deleteArtist(id: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/admin/artists/{id}',
            path: { id },
        });
    }
}
