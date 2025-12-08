import { describe, it, expect } from 'vitest';
import { calculateChartBounds } from './exportUtils';

describe('exportUtils', () => {
    describe('calculateChartBounds', () => {
        it('should return default bounds for empty nodes', () => {
            const bounds = calculateChartBounds([]);
            expect(bounds).toEqual({ minX: 0, minY: 0, maxX: 1200, maxY: 800, width: 1200, height: 800 });
        });

        it('should calculate bounds correctly for single node', () => {
            const nodes = [
                { position: { x: 100, y: 100 }, width: 200, height: 100 }
            ];
            const bounds = calculateChartBounds(nodes);
            expect(bounds).toEqual({
                minX: 100,
                minY: 100,
                maxX: 300,
                maxY: 200,
                width: 200,
                height: 100
            });
        });

        it('should calculate bounds correctly for multiple nodes', () => {
            const nodes = [
                { position: { x: 0, y: 0 }, width: 100, height: 100 },
                { position: { x: 200, y: 200 }, width: 100, height: 100 }
            ];
            const bounds = calculateChartBounds(nodes);
            expect(bounds).toEqual({
                minX: 0,
                minY: 0,
                maxX: 300,
                maxY: 300,
                width: 300,
                height: 300
            });
        });

        it('should prioritize positionAbsolute if available', () => {
            const nodes = [
                {
                    position: { x: 0, y: 0 },
                    positionAbsolute: { x: 500, y: 500 },
                    width: 100,
                    height: 100
                }
            ];
            const bounds = calculateChartBounds(nodes);
            expect(bounds).toEqual({
                minX: 500,
                minY: 500,
                maxX: 600,
                maxY: 600,
                width: 100,
                height: 100
            });
        });
    });
});
