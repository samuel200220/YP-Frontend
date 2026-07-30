import type { CancelablePromise } from '@/lib/core/CancelablePromise';
import { OpenAPI } from '@/lib/core/OpenAPI';
import { request as __request } from '@/lib/core/request';
import type {
    BusinessActorGovernance,
    OrganizationGovernance,
    GovernanceDecisionRequest,
} from '@/types/provisioning';

/**
 * Gouvernance admin du nouveau pipeline : approbation / rejet des Business Actors puis des
 * organisations. Le backend relaie le JWT de l'admin connecté à la gouvernance Kernel
 * (aucun compte technique, aucun MFA par action — le MFA éventuel est géré au login).
 */
export class AdminGovernanceService {
    // ── Business Actors ──
    public static listBusinessActors(status?: string): CancelablePromise<Array<BusinessActorGovernance>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/admin/business-actors',
            query: { status },
        });
    }

    public static approveBusinessActor(
        id: string,
        request?: GovernanceDecisionRequest,
    ): CancelablePromise<BusinessActorGovernance> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/business-actors/{id}/approve',
            path: { id },
            body: request,
        });
    }

    public static rejectBusinessActor(
        id: string,
        request?: GovernanceDecisionRequest,
    ): CancelablePromise<BusinessActorGovernance> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/business-actors/{id}/reject',
            path: { id },
            body: request,
        });
    }

    // ── Organisations ──
    public static listOrganizations(status?: string): CancelablePromise<Array<OrganizationGovernance>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/admin/organizations',
            query: { status },
        });
    }

    public static approveOrganization(
        id: string,
        request?: GovernanceDecisionRequest,
    ): CancelablePromise<OrganizationGovernance> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/organizations/{id}/approve',
            path: { id },
            body: request,
        });
    }

    public static rejectOrganization(
        id: string,
        request?: GovernanceDecisionRequest,
    ): CancelablePromise<OrganizationGovernance> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/admin/organizations/{id}/reject',
            path: { id },
            body: request,
        });
    }
}
