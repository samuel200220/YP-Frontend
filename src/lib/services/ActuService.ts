import type { ActuCreateRequest } from '../models/ActuCreateRequest';
import type { ActuResponse } from '../models/ActuResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class ActuService {
    /**
     * Lister les actualités de l'artiste connecté (Dashboard)
     */
    public static getMyActu(): CancelablePromise<Array<ActuResponse>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/news/me',
        });
    }

    /**
     * Créer une actualité (Artiste)
     */
    public static createActu(
        requestBody: ActuCreateRequest,
    ): CancelablePromise<ActuResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/news',
            body: requestBody,
            mediaType: 'application/json',
        });
    }

    /**
     * Modifier une actualité (Artiste propriétaire)
     */
    public static updateActu(
        id: string,
        requestBody: ActuCreateRequest,
    ): CancelablePromise<ActuResponse> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/news/{id}',
            path: { id },
            body: requestBody,
            mediaType: 'application/json',
        });
    }

    /**
     * Supprimer une actualité (Artiste propriétaire)
     */
    public static deleteActu(id: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/news/{id}',
            path: { id },
        });
    }

    /**
     * Lister les actualités d'un artiste par slug (public)
     */
    public static getActuByArtistSlug(
        artistSlug: string,
    ): CancelablePromise<Array<ActuResponse>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/public/{artistSlug}/news',
            path: {
                artistSlug,
            },
        });
    }
}
