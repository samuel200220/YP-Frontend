/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Wallet } from '../models/Wallet';
import type { WalletTransaction } from '../models/WalletTransaction';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export type WalletSummary = {
    walletId?: string;
    balance?: number;
    currency?: string;
    totalRevenue?: number;
    monthlyRevenue?: number;
    totalWithdrawn?: number;
    transactionsCount?: number;
    blockchainWalletId?: string;
    blockchainFingerprint?: string;
    kernelWalletId?: string;
    payoutPhone?: string;
    payoutNetwork?: string;
    lastUpdatedAt?: string;
};

export type WithdrawalChallenge = {
    challengeToken: string;
    expiresInSeconds?: number;
    codePreview?: string;
};

export class WalletPayoutService {
    public static getSummary(): CancelablePromise<WalletSummary> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/wallet/summary',
        });
    }

    public static getWithdrawalAvailability(): CancelablePromise<{ available: boolean }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/wallet/withdrawals/availability',
        });
    }

    public static requestWithdrawalChallenge(
        amount: number,
        phoneNumber?: string,
    ): CancelablePromise<WithdrawalChallenge> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/wallet/withdraw/challenge',
            query: {
                'amount': amount,
                'phoneNumber': phoneNumber,
            },
        });
    }

    public static requestPayout(
        amount: number,
        phoneNumber?: string,
        method: string = 'MOBILE_MONEY',
        challengeToken?: string,
        code?: string,
    ): CancelablePromise<Record<string, string>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/wallet/withdraw',
            query: {
                'amount': amount,
                'phoneNumber': phoneNumber,
                'method': method,
                'challengeToken': challengeToken,
                'code': code,
            },
        });
    }

    public static updatePayoutSettings(
        phoneNumber: string,
        network: string,
    ): CancelablePromise<Record<string, string>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/wallet/settings/payout',
            query: {
                'phoneNumber': phoneNumber,
                'network': network,
            },
        });
    }

    public static getTransactionHistory(): CancelablePromise<Array<WalletTransaction>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/wallet/transactions',
        });
    }

    public static getBalance(): CancelablePromise<Wallet> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/wallet/balance',
        });
    }
}
