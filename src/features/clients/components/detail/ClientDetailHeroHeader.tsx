import React from 'react';
import { PencilIcon, Share2Icon } from '../../../../constants';
import { Client, Profile } from '../../../../types';

interface ClientDetailHeroHeaderProps {
    client: Client;
    profile: Profile;
    onEditClient: (client: Client) => void;
    onSharePortal: (client: Client) => void;
}

export const ClientDetailHeroHeader: React.FC<ClientDetailHeroHeaderProps> = ({
    client,
    profile,
    onEditClient,
    onSharePortal,
}) => {
    const initials = client.name
        .split(/[\s&]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div
            className="relative overflow-hidden rounded-2xl border border-brand-border/30 bg-brand-accent mb-4 bg-cover bg-center"
            style={profile.publicPageConfig?.backgroundImages?.clientDetail ? { backgroundImage: `url(${profile.publicPageConfig.backgroundImages.clientDetail})` } : undefined}
        >
            <div className="absolute inset-0 bg-black/55 pointer-events-none" />
            <div className="absolute inset-x-0 top-0 h-px bg-white/20 pointer-events-none" />

            <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl overflow-hidden bg-white/15 backdrop-blur-sm flex items-center justify-center flex-shrink-0 border border-white/25">
                        {client.avatarUrl ? (
                            <img src={client.avatarUrl} alt={`Foto ${client.name}`} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                        ) : (
                            <span className="text-white font-bold text-lg sm:text-2xl tracking-tight select-none">{initials}</span>
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">Detail Pengantin</p>
                        <h2 className="mt-1 text-lg sm:text-2xl font-bold text-white leading-tight break-words">{client.name}</h2>
                        <div className="mt-2 flex flex-wrap gap-2">
                            <span className="inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-full bg-white/12 text-white text-[11px] font-medium border border-white/20">
                                Terdaftar {new Date(client.since).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:ml-auto sm:flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => onEditClient(client)}
                        className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                        <PencilIcon className="w-4 h-4" />
                        <span>Edit Pengantin</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onSharePortal(client)}
                        className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-500/40 text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                        <Share2Icon className="w-4 h-4" />
                        <span>Bagikan Portal</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
