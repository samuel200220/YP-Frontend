/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Subscription } from '../models/Subscription';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SubscriptionsService {
    public static checkoutUpgrade(
        plan: 'FREE' | 'PRO' | 'ELITE',
        phoneNumber?: string,
        provider?: string,
        method?: string,
    ): CancelablePromise<Record<string, string>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/subscription/upgrade/checkout',
            query: {
                'plan': plan,
                'phoneNumber': phoneNumber,
                'provider': provider,
                'method': method,
            },
        });
    }

    public static getPlans(): CancelablePromise<Array<Record<string, any>>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/subscription/plans',
        });
    }

    public static getMyPlan(): CancelablePromise<Subscription> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/subscription/my-plan',
        });
    }

    public static cancelSubscription(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/subscription/cancel',
        });
    }
}
