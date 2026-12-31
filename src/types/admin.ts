export interface PendingArtist {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    artistName: string;
    slug: string;
    location?: string | null;
    specialties?: string[];
    bio?: string | null;
    status: string;
    kernelUserId?: string;
    kernelActorId?: string;
    organizationId?: string;
    tenantId?: string;
    createdAt: string;
}

export interface RegisteredArtist {
    id: string;
    name: string;
    slug: string;
    email: string;
    status: string;
}

export type AdminRecord = Record<string, unknown>;
