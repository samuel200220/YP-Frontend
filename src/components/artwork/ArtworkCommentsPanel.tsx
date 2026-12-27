'use client';

import { useState } from 'react';
import { Heart, ThumbsDown, MessageSquare, Send, Trash2, CornerDownRight, Loader2 } from 'lucide-react';
import {
    useArtworkReactions, useToggleArtworkLike,
    useArtworkComments, useAddArtworkComment, useDeleteArtworkComment,
    useCommentReplies, useAddReply, useDeleteReply,
} from '@/hooks/artwork/useArtworkRatings';
import { useAuthStore } from '@/store/authStore';
import { getApiErrorMessage } from '@/lib/api-error-handler';
import { toast } from '@/lib/toast';
import type { ArtworkRatingComment } from '@/types/artwork-rating';

/**
 * Panneau réactions + commentaires (avec réponses) d'une œuvre, adossé au module ratings du kernel.
 * Réservé aux utilisateurs connectés pour les écritures ; lecture accessible aux connectés.
 */
export default function ArtworkCommentsPanel({ artworkId }: { artworkId?: string }) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

    if (!artworkId) return null;

    if (!isAuthenticated) {
        return (
            <div className="p-4 rounded-xl bg-black/[0.03] border border-black/5 text-sm text-black/50 text-center">
                Connectez-vous pour aimer et commenter cette œuvre.
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <ReactionsBar artworkId={artworkId} />
            <CommentsSection artworkId={artworkId} />
        </div>
    );
}

/* ─────────────────────────  Réactions  ───────────────────────── */
function ReactionsBar({ artworkId }: { artworkId: string }) {
    const { data: reactions, isLoading } = useArtworkReactions(artworkId);
    const toggle = useToggleArtworkLike(artworkId);

    const act = (isLike: boolean) => {
        toggle.mutate(isLike, { onError: (e) => toast.error(getApiErrorMessage(e), 'Réaction') });
    };

    if (isLoading) return <div className="h-9 flex items-center text-black/30"><Loader2 size={16} className="animate-spin" /></div>;

    return (
        <div className="flex items-center gap-3">
            <button
                onClick={() => act(true)}
                disabled={toggle.isPending}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors
                    ${reactions?.hasLiked ? 'bg-rose-500 border-rose-500 text-white' : 'border-black/15 text-black/60 hover:border-rose-400 hover:text-rose-500'}`}
            >
                <Heart size={16} className={reactions?.hasLiked ? 'fill-current' : ''} />
                {reactions?.totalLikes ?? 0}
            </button>
            <button
                onClick={() => act(false)}
                disabled={toggle.isPending}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors
                    ${reactions?.hasDisliked ? 'bg-black border-black text-white' : 'border-black/15 text-black/60 hover:border-black/40'}`}
            >
                <ThumbsDown size={16} className={reactions?.hasDisliked ? 'fill-current' : ''} />
                {reactions?.totalDislikes ?? 0}
            </button>
        </div>
    );
}

/* ─────────────────────────  Commentaires  ───────────────────────── */
function CommentsSection({ artworkId }: { artworkId: string }) {
    const { data: comments, isLoading } = useArtworkComments(artworkId);
    const add = useAddArtworkComment(artworkId);
    const [content, setContent] = useState('');

    const submit = async () => {
        const value = content.trim();
        if (!value) return;
        try {
            await add.mutateAsync(value);
            setContent('');
        } catch (e) {
            toast.error(getApiErrorMessage(e), 'Commentaire');
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-black/70">
                <MessageSquare size={16} /> Commentaires {comments ? `(${comments.length})` : ''}
            </div>

            <div className="flex items-end gap-2">
                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(); }}
                    rows={2}
                    placeholder="Écrire un commentaire…"
                    className="flex-1 bg-black/[0.03] border border-black/10 rounded-xl px-3 py-2 text-sm outline-none focus:border-accent resize-none"
                />
                <button
                    onClick={() => void submit()}
                    disabled={add.isPending || !content.trim()}
                    className="p-2.5 rounded-xl bg-accent text-white hover:bg-accent/90 disabled:opacity-50"
                    aria-label="Envoyer"
                >
                    {add.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
            </div>

            {isLoading ? (
                <div className="py-6 flex justify-center text-black/30"><Loader2 size={18} className="animate-spin" /></div>
            ) : (comments && comments.length > 0) ? (
                <ul className="space-y-3">
                    {comments.map((c) => <CommentItem key={c.id} artworkId={artworkId} comment={c} />)}
                </ul>
            ) : (
                <p className="text-sm text-black/40 italic py-2">Aucun commentaire pour le moment.</p>
            )}
        </div>
    );
}

function CommentItem({ artworkId, comment }: { artworkId: string; comment: ArtworkRatingComment }) {
    const currentUserId = useAuthStore((s) => s.user?.kernelUserId);
    const del = useDeleteArtworkComment(artworkId);
    const [showReplies, setShowReplies] = useState(false);

    const isOwner = !!currentUserId && comment.authorId === currentUserId;

    return (
        <li className="p-3 rounded-xl bg-black/[0.02] border border-black/5">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-black/80">{comment.authorName || 'Utilisateur'}</p>
                    <p className="text-sm text-black/70 whitespace-pre-wrap break-words">{comment.content}</p>
                    <p className="text-[11px] text-black/35 mt-1">{formatDate(comment.createdAt)}</p>
                </div>
                {isOwner && (
                    <button
                        onClick={() => del.mutate(comment.id, { onError: (e) => toast.error(getApiErrorMessage(e), 'Suppression') })}
                        className="p-1.5 text-black/30 hover:text-rose-500 shrink-0"
                        aria-label="Supprimer"
                    >
                        <Trash2 size={14} />
                    </button>
                )}
            </div>

            <button
                onClick={() => setShowReplies((v) => !v)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-black/45 hover:text-accent"
            >
                <CornerDownRight size={12} /> {showReplies ? 'Masquer les réponses' : 'Répondre / voir les réponses'}
            </button>

            {showReplies && <RepliesThread commentId={comment.id} currentUserId={currentUserId} />}
        </li>
    );
}

function RepliesThread({ commentId, currentUserId }: { commentId: string; currentUserId?: string }) {
    const { data: replies, isLoading } = useCommentReplies(commentId);
    const add = useAddReply(commentId);
    const del = useDeleteReply(commentId);
    const [content, setContent] = useState('');

    const submit = async () => {
        const value = content.trim();
        if (!value) return;
        try {
            await add.mutateAsync(value);
            setContent('');
        } catch (e) {
            toast.error(getApiErrorMessage(e), 'Réponse');
        }
    };

    return (
        <div className="mt-2 pl-4 border-l-2 border-black/10 space-y-2">
            {isLoading ? (
                <div className="py-1 text-black/30"><Loader2 size={14} className="animate-spin" /></div>
            ) : (replies ?? []).map((r) => {
                const isOwner = !!currentUserId && r.authorId === currentUserId;
                return (
                    <div key={r.id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-black/70">{r.authorName || 'Utilisateur'}</p>
                            <p className="text-xs text-black/65 whitespace-pre-wrap break-words">{r.content}</p>
                            <p className="text-[10px] text-black/35">{formatDate(r.createdAt)}</p>
                        </div>
                        {isOwner && (
                            <button
                                onClick={() => del.mutate(r.id, { onError: (e) => toast.error(getApiErrorMessage(e), 'Suppression') })}
                                className="p-1 text-black/30 hover:text-rose-500 shrink-0"
                                aria-label="Supprimer la réponse"
                            >
                                <Trash2 size={12} />
                            </button>
                        )}
                    </div>
                );
            })}

            <div className="flex items-end gap-2">
                <input
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                    placeholder="Répondre…"
                    className="flex-1 bg-black/[0.03] border border-black/10 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                />
                <button
                    onClick={() => void submit()}
                    disabled={add.isPending || !content.trim()}
                    className="p-2 rounded-lg bg-accent/90 text-white hover:bg-accent disabled:opacity-50"
                    aria-label="Envoyer la réponse"
                >
                    {add.isPending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                </button>
            </div>
        </div>
    );
}

function formatDate(value?: string): string {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
