'use client';

import { useState } from 'react';
import AdminArtistsPage from '../artists/page';
import ContentModeration from '@/components/admin/ContentModeration';

const TABS = [
    { id: 'painters', label: 'Peintres à vérifier' },
    { id: 'contents', label: 'Fiches et roadmaps' },
] as const;

export default function PainterModerationPage() {
    const [tab, setTab] = useState<(typeof TABS)[number]['id']>('painters');

    return (
        <div>
            <p className="text-[10px] uppercase tracking-widest font-bold text-accent mb-3">Modération des peintres</p>
            <div role="tablist" className="flex gap-2 mb-8 border-b border-foreground/10">
                {TABS.map(({ id, label }) => (
                    <button
                        key={id}
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => setTab(id)}
                        className={`px-4 py-3 text-sm font-bold border-b-2 ${
                            tab === id ? 'border-accent text-accent' : 'border-transparent text-foreground/50'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {tab === 'painters' ? <AdminArtistsPage /> : <ContentModeration />}
        </div>
    );
}
