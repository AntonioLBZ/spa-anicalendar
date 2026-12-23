import { createPersistedStore } from './create-persisted-store';

import type { KeyValueStorage } from '@/application/storage';

const browserStorage: KeyValueStorage = {
    getItem: (key) => (typeof window === 'undefined' ? null : window.localStorage.getItem(key)),
    setItem: (key, value) => window.localStorage.setItem(key, value),
};

const createBrowserStore = <T>(key: string, defaults: T, merge?: (defaults: T, saved: T) => T) =>
    createPersistedStore(browserStorage, key, defaults, merge);

export { createBrowserStore };
