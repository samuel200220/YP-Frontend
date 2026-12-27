import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArtworkRatingService } from '@/services/artwork/rating.service';
import type { ArtworkReactions } from '@/types/artwork-rating';

const reactionsKey = (id: string) => ['artwork', 'reactions', id];
const commentsKey = (id: string) => ['artwork', 'comments', id];
const repliesKey = (id: string) => ['artwork', 'replies', id];

/* ── Réactions ── */
export function useArtworkReactions(artworkId?: string) {
    return useQuery({
        queryKey: reactionsKey(artworkId ?? ''),
        queryFn: () => ArtworkRatingService.getReactions(artworkId!),
        enabled: !!artworkId,
        refetchOnWindowFocus: false,
    });
}

export function useToggleArtworkLike(artworkId: string) {
    const qc = useQueryClient();
    return useMutation({
        // isLike=true -> like ; isLike=false -> dislike (le kernel remplace le vote)
        mutationFn: (isLike: boolean) => ArtworkRatingService.like(artworkId, isLike),
        onMutate: async (isLike) => {
            await qc.cancelQueries({ queryKey: reactionsKey(artworkId) });
            const prev = qc.getQueryData<ArtworkReactions>(reactionsKey(artworkId));
            if (prev) {
                // Mise à jour optimiste : bascule/retrait selon l'état courant
                const next = { ...prev };
                if (isLike) {
                    if (!prev.hasLiked) { next.hasLiked = true; next.totalLikes = prev.totalLikes + 1; }
                    if (prev.hasDisliked) { next.hasDisliked = false; next.totalDislikes = Math.max(0, prev.totalDislikes - 1); }
                } else {
                    if (!prev.hasDisliked) { next.hasDisliked = true; next.totalDislikes = prev.totalDislikes + 1; }
                    if (prev.hasLiked) { next.hasLiked = false; next.totalLikes = Math.max(0, prev.totalLikes - 1); }
                }
                qc.setQueryData(reactionsKey(artworkId), next);
            }
            return { prev };
        },
        onError: (_e, _v, ctx) => {
            if (ctx?.prev) qc.setQueryData(reactionsKey(artworkId), ctx.prev);
        },
        onSettled: () => qc.invalidateQueries({ queryKey: reactionsKey(artworkId) }),
    });
}

export function useRateArtwork(artworkId: string) {
    return useMutation({
        mutationFn: ({ score, feedback }: { score: number; feedback?: string }) =>
            ArtworkRatingService.rate(artworkId, score, feedback),
    });
}

/* ── Commentaires ── */
export function useArtworkComments(artworkId?: string) {
    return useQuery({
        queryKey: commentsKey(artworkId ?? ''),
        queryFn: () => ArtworkRatingService.getComments(artworkId!),
        enabled: !!artworkId,
        refetchOnWindowFocus: false,
    });
}

export function useAddArtworkComment(artworkId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (content: string) => ArtworkRatingService.addComment(artworkId, content),
        onSuccess: () => qc.invalidateQueries({ queryKey: commentsKey(artworkId) }),
    });
}

export function useDeleteArtworkComment(artworkId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (commentId: string) => ArtworkRatingService.deleteComment(commentId),
        onSuccess: () => qc.invalidateQueries({ queryKey: commentsKey(artworkId) }),
    });
}

/* ── Réponses ── */
export function useCommentReplies(commentId?: string, enabled = true) {
    return useQuery({
        queryKey: repliesKey(commentId ?? ''),
        queryFn: () => ArtworkRatingService.getReplies(commentId!),
        enabled: !!commentId && enabled,
        refetchOnWindowFocus: false,
    });
}

export function useAddReply(commentId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (content: string) => ArtworkRatingService.addReply(commentId, content),
        onSuccess: () => qc.invalidateQueries({ queryKey: repliesKey(commentId) }),
    });
}

export function useDeleteReply(commentId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (replyId: string) => ArtworkRatingService.deleteReply(replyId),
        onSuccess: () => qc.invalidateQueries({ queryKey: repliesKey(commentId) }),
    });
}
