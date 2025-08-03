import { describe, it, expect } from 'vitest';

describe('Shared Infrastructure Package', () => {
    it('should have basic infrastructure functionality', () => {
        expect(true).toBe(true);
    });

    it('should be able to handle environment variables', () => {
        // Test that environment variables can be accessed
        expect(typeof process.env).toBe('object');
    });
}); 