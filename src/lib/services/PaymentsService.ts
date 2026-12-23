/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PaymentResponse } from '../models/PaymentResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class PaymentsService {
    /**
     * Point d'entrée pour les callbacks de paiement (Kernel)
     */
    public static handlePaymentCallback(
        requestBody: Record<string, string>,
    ): CancelablePromise<string> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/payment/callback',
            body: requestBody,
            mediaType: 'application/json',
        });
    }

    /**
     * Consulter son historique de paiements (Acheteur)
     */
    public static getPaymentHistory(): CancelablePromise<Array<PaymentResponse>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/payment/history',
        });
    }

    /**
     * Consulter les paiements reçus (Artiste)
     */
    public static getReceivedPayments(): CancelablePromise<Array<PaymentResponse>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/payment/received',
        });
    }

    /**
     * Consulter le détail d'un paiement par sa référence métier
     */
    public static getPaymentDetails(
        referenceId: string,
    ): CancelablePromise<PaymentResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/payment/{referenceId}',
            path: {
                'referenceId': referenceId,
            },
        });
    }

    /**
     * Statut d'un paiement, vérifié auprès du Kernel (GET /api/payments/checkout-sessions/{id}).
     */
    public static getPaymentStatus(
        referenceId: string,
    ): CancelablePromise<{
        referenceId: string;
        status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
        paymentId?: string;
        sessionId?: string;
        checkoutSessionId?: string;
        kernelOrderId?: string;
        checkoutUrl?: string;
        redirectUrl?: string;
        referenceType?: string;
        failureReason?: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/payment/status/{referenceId}',
            path: {
                'referenceId': referenceId,
            },
        });
    }

    /**
     * Statut d'un paiement par identifiant de session Caisse Yowyob (vérifié auprès du Kernel).
     */
    public static getSessionStatus(
        sessionId: string,
    ): CancelablePromise<{
        referenceId: string;
        status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
        paymentId?: string;
        sessionId?: string;
        checkoutSessionId?: string;
        kernelOrderId?: string;
        checkoutUrl?: string;
        redirectUrl?: string;
        referenceType?: string;
        failureReason?: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/payment/sessions/{sessionId}/status',
            path: {
                'sessionId': sessionId,
            },
        });
    }
}
