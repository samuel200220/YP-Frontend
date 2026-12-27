/**
 * Types du nouveau pipeline de provisioning KSM (auto-service artiste + gouvernance admin).
 * Le frontend n'appelle jamais le Kernel : tout passe par le backend YowPainter.
 */

/** Statuts locaux YowPainter du parcours artiste (miroir de ArtistRegistrationStatus côté backend). */
export type ArtistProvisioningStatus =
    | 'PENDING_EMAIL'
    | 'EMAIL_VERIFIED'
    | 'BA_PENDING_APPROVAL'
    | 'BA_APPROVED'
    | 'ORG_PENDING_APPROVAL'
    | 'ACTIVE'
    | 'REJECTED';

/** Réponse de GET /api/artist/provisioning/status — consommée par le Stepper. */
export interface ProvisioningStatusResponse {
    status: ArtistProvisioningStatus | string;
    step: number;
    stepLabel: string;
    governanceStatus?: string | null;
    businessActorId?: string | null;
    organizationId?: string | null;
    tenantId?: string | null;
    canSubmitBusinessActor: boolean;
    canCreateOrganization: boolean;
    message?: string;
}

/** Formulaire « Devenir Business Actor » (POST /api/artist/provisioning/business-actor). */
export interface BecomeBusinessActorRequest {
    name: string;
    businessId?: string;
    niu?: string;
    tradeRegistryNumber?: string;
    website?: string;
    contactPhone?: string;
    businessAddress?: string;
    businessProfile?: string;
}

/** Formulaire « Créer mon organisation » (POST /api/artist/provisioning/organization). */
export interface CreateArtistOrganizationRequest {
    name: string;
    longName?: string;
    code?: string;
    email?: string;
}

/** Vue admin d'un Business Actor à gouverner. */
export interface BusinessActorGovernance {
    businessActorId: string;
    actorId?: string;
    code?: string;
    name?: string;
    governanceStatus?: string;
    niu?: string;
    tradeRegistryNumber?: string;
    artistEmail?: string;
    localStatus?: string;
}

/** Vue admin d'une organisation à gouverner. */
export interface OrganizationGovernance {
    organizationId: string;
    businessActorId?: string;
    code?: string;
    shortName?: string;
    longName?: string;
    status?: string;
    artistEmail?: string;
    localStatus?: string;
}

/** Décision de gouvernance (motif optionnel). */
export interface GovernanceDecisionRequest {
    reason?: string;
}
