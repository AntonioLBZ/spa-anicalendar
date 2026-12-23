import { describe, expect, it, vi } from 'vitest';

import { MemoryStorage } from '@/lib/test/memory-storage';

import { createPersistedStore } from '../create-persisted-store';

describe('createPersistedStore', () => {
    it('persists every update under its key', () => {
        const memoryStorage = new MemoryStorage();
        const store = createPersistedStore<number[]>(memoryStorage, 'persisted-store-test', []);

        store.set([1, 2]);

        expect(JSON.parse(memoryStorage.getItem('persisted-store-test') ?? 'null')).toEqual([1, 2]);
    });

    it('keeps the value in memory and still notifies when storage rejects the write', () => {
        const memoryStorage = new MemoryStorage();
        const store = createPersistedStore<number[]>(memoryStorage, 'persisted-store-blocked', []);
        const listener = vi.fn();
        store.subscribe(listener);
        vi.spyOn(memoryStorage, 'setItem').mockImplementation(() => {
            throw new DOMException('blocked', 'SecurityError');
        });

        expect(() => store.set([7])).not.toThrow();

        expect(store.getSnapshot()).toEqual([7]);
        expect(listener).toHaveBeenCalledTimes(1);
    });
});
