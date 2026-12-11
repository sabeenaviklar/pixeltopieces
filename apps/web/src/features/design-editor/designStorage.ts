import type { EditorDocument, PreflightSummary } from './types';

export interface StoredDesignRecord {
    document: EditorDocument;
    frontFileId: string;
    backFileId?: string | null;
    preflight?: PreflightSummary | null;
    updatedAt: string;
}

const FILE_KEY_PREFIX = 'pxp:design:file:';
const DRAFT_KEY_PREFIX = 'pxp:design:draft:';

function safeReadJson<T>(key: string): T | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
        const raw = window.localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
    } catch {
        return null;
    }
}

function safeWriteJson(key: string, value: unknown): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Ignore storage quota or private browsing errors cleanly.
    }
}

function safeRemoveKey(key: string): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.removeItem(key);
    } catch {
        // Ignore storage errors.
    }
}

export function saveDesignForFileId(
    frontFileId: string,
    record: Omit<StoredDesignRecord, 'updatedAt'>,
): void {
    const payload: StoredDesignRecord = {
        ...record,
        updatedAt: new Date().toISOString(),
    };
    safeWriteJson(`${FILE_KEY_PREFIX}${frontFileId}`, payload);
    if (record.document.productSlug) {
        safeWriteJson(`${DRAFT_KEY_PREFIX}${record.document.productSlug}`, payload);
    }
}

export function loadDesignByFileId(
    frontFileId: string,
): StoredDesignRecord | null {
    return safeReadJson<StoredDesignRecord>(`${FILE_KEY_PREFIX}${frontFileId}`);
}

export function loadDesignDraft(
    productSlug: string,
): StoredDesignRecord | null {
    return safeReadJson<StoredDesignRecord>(`${DRAFT_KEY_PREFIX}${productSlug}`);
}

export function clearDesignDraft(productSlug: string): void {
    safeRemoveKey(`${DRAFT_KEY_PREFIX}${productSlug}`);
}
