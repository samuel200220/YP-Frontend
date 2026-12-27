import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';

export class InvoicesService {
    public static getMyPurchases(): CancelablePromise<Array<Record<string, any>>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/invoices/my-purchases',
        });
    }

    public static getMySales(): CancelablePromise<Array<Record<string, any>>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/invoices/my-sales',
        });
    }

    public static getInvoicePdfUrl(invoiceNumber: string): string {
        const baseUrl = OpenAPI.BASE || '';
        return `${baseUrl}/api/invoices/${invoiceNumber}/pdf`;
    }

    /**
     * Télécharge la facture PDF avec le jeton Bearer courant (sans ouvrir un onglet 401).
     */
    public static async downloadPdf(invoiceNumber: string): Promise<void> {
        const url = this.getInvoicePdfUrl(invoiceNumber);
        const token = typeof OpenAPI.TOKEN === 'function'
            ? await OpenAPI.TOKEN({ method: 'GET', url: `/api/invoices/${invoiceNumber}/pdf` })
            : OpenAPI.TOKEN;

        const headers: Record<string, string> = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch(url, { headers });
        if (!res.ok) {
            throw new Error(`Impossible de télécharger la facture (${res.status})`);
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${invoiceNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    }
}
