/**
 * Réactions et commentaires par œuvre, adossés au module ratings du kernel via le backend YowPainter.
 * Le frontend n'appelle jamais le kernel directement.
 */

export interface ArtworkReactions {
    totalLikes: number;
    totalDislikes: number;
    hasLiked: boolean;
    hasDisliked: boolean;
}

export interface ArtworkRatingComment {
    id: string;
    authorName?: string;
    authorId?: string;
    content: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface ArtworkCommentReply {
    id: string;
    commentId?: string;
    authorName?: string;
    authorId?: string;
    content: string;
    createdAt?: string;
}
