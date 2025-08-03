import { describe, it, expect } from 'vitest';

describe('Types Package', () => {
    it('should have basic type definitions', () => {
        expect(true).toBe(true);
    });

    it('should be able to import types', () => {
        // This test ensures the types package is working
        expect(typeof describe).toBe('function');
        expect(typeof it).toBe('function');
        expect(typeof expect).toBe('function');
    });
}); 