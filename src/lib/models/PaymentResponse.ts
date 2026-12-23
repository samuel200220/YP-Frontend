/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PaymentResponse = {
    id?: string;
    userId?: string;
    payerEmail?: string;
    referenceId?: string;
    referenceType?: string;
    amount?: number;
    currency?: string;
    status?: PaymentResponse.status;
    checkoutSessionId?: string;
    kernelOrderId?: string;
    provider?: string;
    method?: string;
    providerReference?: string;
    checkoutUrl?: string;
    redirectUrl?: string;
    phoneNumber?: string;
    tenantId?: string;
    invoiceId?: string;
    failureReason?: string;
    createdAt?: string;
    updatedAt?: string;
};
export namespace PaymentResponse {
    export enum status {
        PENDING = 'PENDING',
        SUCCEEDED = 'SUCCEEDED',
        FAILED = 'FAILED',
        REFUNDED = 'REFUNDED',
    }
}
