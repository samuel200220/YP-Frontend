export interface PendingArtist {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    artistName: string;
    slug: string;
    status: string;
    kernelUserId?: string;
    kernelActorId?: string;
    organizationId?: string;
    tenantId?: string;
    createdAt: string;
}

// Le nouveau pipeline KSM utilise les types de gouvernance de `@/types/provisioning`
// (BusinessActorGovernance, OrganizationGovernance). L'ancien flux d'approbation MFA
// (ApproveArtistRequest / ApproveArtistMfaRequest / ApproveArtistMfaResponse) a été supprimé.

export type AdminRecord = Record<string, unknown>;
