import type { CancelablePromise } from '@/lib/core/CancelablePromise';
import { OpenAPI } from '@/lib/core/OpenAPI';
import { request as __request } from '@/lib/core/request';
import type {
    ProvisioningStatusResponse,
    BecomeBusinessActorRequest,
    CreateArtistOrganizationRequest,
} from '@/types/provisioning';

/**
 * Auto-service du parcours de provisioning de l'artiste (nouveau pipeline KSM).
 * Tous les appels passent par le backend YowPainter, qui relaie le JWT de l'artiste au Kernel.
 */
export class ArtistProvisioningService {
    /** État courant du parcours (pour le Stepper). */
    public static getStatus(): CancelablePromise<ProvisioningStatusResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/artist/provisioning/status',
        });
    }

    /** Étape « Devenir Business Actor ». */
    public static becomeBusinessActor(
        request: BecomeBusinessActorRequest,
    ): CancelablePromise<ProvisioningStatusResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artist/provisioning/business-actor',
            body: request,
        });
    }

    /** Étape « Créer mon organisation » (Business Actor approuvé). */
    public static createOrganization(
        request: CreateArtistOrganizationRequest,
    ): CancelablePromise<ProvisioningStatusResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artist/provisioning/organization',
            body: request,
        });
    }
}
