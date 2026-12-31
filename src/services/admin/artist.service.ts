import type { CancelablePromise } from '@/lib/core/CancelablePromise';
import { OpenAPI } from '@/lib/core/OpenAPI';
import { request as __request } from '@/lib/core/request';
import type { RegisteredArtist } from '@/types/admin';

export class AdminArtistService {
    public static getAllArtists(): CancelablePromise<Array<RegisteredArtist>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/admin/tenants',
        });
    }

    /** Suppression definitive du compte et de ses contenus associés. */
    public static deleteArtist(id: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/admin/artists/{id}',
            path: { id },
        });
    }
}
