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

export interface ApproveArtistRequest {
    bootstrapMfaCode?: string | null;
    kernelActorId?: string | null;
}

export interface ApproveArtistMfaRequest {
    mfaCode: string;
}

export interface ApproveArtistMfaResponse {
    status: 'ACTIVE' | 'MFA_REQUIRED' | 'ERROR';
    message?: string;
    mfaSessionId?: string;
    organizationId?: string;
    kernelActorId?: string;
}

export type AdminRecord = Record<string, unknown>;
