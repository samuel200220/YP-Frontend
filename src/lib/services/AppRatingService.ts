/* Service de notation / avis sur l'application YowPainter (via le backend → kernel). */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export interface AppTestimonial {
    id: string;
    authorName: string;
    content: string;
    createdAt: string;
}

export interface AppRatingStats {
    totalLikes: number;
    totalDislikes: number;
}

export interface MyRating {
    hasLiked: boolean;
    hasDisliked: boolean;
}

export class AppRatingService {
    /** Noter l'application (score 1..5 + retour optionnel). */
    public static rate(score: number, feedback?: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/ratings/rate',
            body: { score, feedback },
            mediaType: 'application/json',
        });
    }

    /** J'aime / je n'aime pas l'application. */
    public static like(isLike: boolean): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/ratings/like',
            body: { like: isLike },
            mediaType: 'application/json',
        });
    }

    /** Laisser un avis/témoignage sur l'application. */
    public static addTestimonial(content: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/ratings/testimonials',
            body: { content },
            mediaType: 'application/json',
        });
    }

    /** Ma position (liké / disliké). */
    public static getMyRating(): CancelablePromise<MyRating> {
        return __request(OpenAPI, { method: 'GET', url: '/api/ratings/me' });
    }

    /** Liste publique des avis/témoignages. */
    public static getTestimonials(): CancelablePromise<Array<AppTestimonial>> {
        return __request(OpenAPI, { method: 'GET', url: '/api/public/ratings/testimonials' });
    }

    /** Statistiques publiques (likes / dislikes). */
    public static getStats(): CancelablePromise<AppRatingStats> {
        return __request(OpenAPI, { method: 'GET', url: '/api/public/ratings/stats' });
    }
}
