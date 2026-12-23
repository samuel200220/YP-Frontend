import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminGovernanceService } from '@/services/admin/governance.service';
import type { GovernanceDecisionRequest } from '@/types/provisioning';

const BA_KEY = (status?: string) => ['admin', 'governance', 'business-actors', status ?? 'PENDING_REVIEW'];
const ORG_KEY = (status?: string) => ['admin', 'governance', 'organizations', status ?? 'ALL'];

export function useBusinessActors(status = 'PENDING_REVIEW') {
    return useQuery({
        queryKey: BA_KEY(status),
        queryFn: () => AdminGovernanceService.listBusinessActors(status),
        refetchOnWindowFocus: false,
    });
}

export function useOrganizations(status?: string) {
    return useQuery({
        queryKey: ORG_KEY(status),
        queryFn: () => AdminGovernanceService.listOrganizations(status),
        refetchOnWindowFocus: false,
    });
}

export function useGovernBusinessActor() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, action, reason }: { id: string; action: 'approve' | 'reject'; reason?: string }) => {
            const req: GovernanceDecisionRequest | undefined = reason ? { reason } : undefined;
            return action === 'approve'
                ? AdminGovernanceService.approveBusinessActor(id, req)
                : AdminGovernanceService.rejectBusinessActor(id, req);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'governance', 'business-actors'] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'governance', 'organizations'] });
        },
    });
}

export function useGovernOrganization() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, action, reason }: { id: string; action: 'approve' | 'reject'; reason?: string }) => {
            const req: GovernanceDecisionRequest | undefined = reason ? { reason } : undefined;
            return action === 'approve'
                ? AdminGovernanceService.approveOrganization(id, req)
                : AdminGovernanceService.rejectOrganization(id, req);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'governance', 'organizations'] });
        },
    });
}
