import type { CancelablePromise } from '@/lib/core/CancelablePromise';
import { OpenAPI } from '@/lib/core/OpenAPI';
import { request as __request } from '@/lib/core/request';
import type { ArtworkReactions, ArtworkRatingComment, ArtworkCommentReply } from '@/types/artwork-rating';

/**
 * Réactions (like/dislike, note) et commentaires par œuvre — module ratings du kernel,
 * exposé par le backend YowPainter sous /api/artworks/**.
 */
export class ArtworkRatingService {
    // ── Réactions ──
    public static like(artworkId: string, isLike: boolean): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artworks/{artworkId}/like',
            path: { artworkId },
            body: { isLike },
        });
    }

    public static rate(artworkId: string, score: number, feedback?: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artworks/{artworkId}/rate',
            path: { artworkId },
            body: { score, feedback },
        });
    }

    public static getReactions(artworkId: string): CancelablePromise<ArtworkReactions> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/artworks/{artworkId}/reactions',
            path: { artworkId },
        });
    }

    // ── Commentaires ──
    public static getComments(artworkId: string): CancelablePromise<Array<ArtworkRatingComment>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/artworks/{artworkId}/comments',
            path: { artworkId },
        });
    }

    public static addComment(artworkId: string, content: string): CancelablePromise<ArtworkRatingComment> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artworks/{artworkId}/comments',
            path: { artworkId },
            body: { content },
        });
    }

    public static deleteComment(commentId: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/artworks/comments/{commentId}',
            path: { commentId },
        });
    }

    // ── Réponses ──
    public static getReplies(commentId: string): CancelablePromise<Array<ArtworkCommentReply>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/artworks/comments/{commentId}/replies',
            path: { commentId },
        });
    }

    public static addReply(commentId: string, content: string): CancelablePromise<ArtworkCommentReply> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/artworks/comments/{commentId}/replies',
            path: { commentId },
            body: { content },
        });
    }

    public static deleteReply(replyId: string): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/artworks/comment-replies/{replyId}',
            path: { replyId },
        });
    }
}
