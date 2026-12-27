import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArtistProvisioningService } from '@/services/artist/provisioning.service';
import type {
    BecomeBusinessActorRequest,
    CreateArtistOrganizationRequest,
    ProvisioningStatusResponse,
} from '@/types/provisioning';

const STATUS_KEY = ['artist', 'provisioning', 'status'];

export function useProvisioningStatus(enabled = true) {
    return useQuery({
        queryKey: STATUS_KEY,
        queryFn: () => ArtistProvisioningService.getStatus(),
        enabled,
        refetchOnWindowFocus: false,
    });
}

export function useBecomeBusinessActor() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (request: BecomeBusinessActorRequest): Promise<ProvisioningStatusResponse> =>
            ArtistProvisioningService.becomeBusinessActor(request),
        onSuccess: (data) => {
            queryClient.setQueryData(STATUS_KEY, data);
            queryClient.invalidateQueries({ queryKey: STATUS_KEY });
        },
    });
}

export function useCreateOrganization() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (request: CreateArtistOrganizationRequest): Promise<ProvisioningStatusResponse> =>
            ArtistProvisioningService.createOrganization(request),
        onSuccess: (data) => {
            queryClient.setQueryData(STATUS_KEY, data);
            queryClient.invalidateQueries({ queryKey: STATUS_KEY });
        },
    });
}
