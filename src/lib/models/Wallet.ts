/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Artist } from './Artist';
export type Wallet = {
    id?: string;
    artist?: Artist;
    balance?: number;
    currency?: string;
    lastUpdatedAt?: string;
    blockchainWalletId?: string;
    blockchainFingerprint?: string;
    blockchainPublicKey?: string;
    kernelWalletId?: string;
};
