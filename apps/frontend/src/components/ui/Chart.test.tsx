import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Chart from './Chart';

// Mock canvas context
const mockContext = {
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    getImageData: vi.fn(() => ({ data: new Array(4) })),
    putImageData: vi.fn(),
    createImageData: vi.fn(() => []),
    setTransform: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    fillText: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    measureText: vi.fn(() => ({ width: 0 })),
    transform: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
};

// Mock Chart.js
const mockChart = {
    destroy: vi.fn(),
    update: vi.fn(),
    data: {},
    options: {}
};

// Mock Chart.js constructor
const MockChart = vi.fn().mockImplementation(() => mockChart);

// Mock global Chart
global.Chart = MockChart as any;

// Mock canvas getContext
HTMLCanvasElement.prototype.getContext = vi.fn(() => mockContext);

describe('Chart Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    const mockChartData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr'],
        datasets: [
            {
                label: 'Sales',
                data: [10, 20, 15, 25],
                backgroundColor: '#3B82F6',
                borderColor: '#3B82F6'
            }
        ]
    };

    it('should render chart with basic props', async () => {
        render(
            <Chart
                type="line"
                data={mockChartData}
                title="Sales Chart"
            />
        );

        // Wait for chart to load
        await screen.findByText('Sales Chart');
        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({
                type: 'line',
                data: expect.any(Object),
                options: expect.any(Object)
            })
        );
    });

    it('should render chart without title', async () => {
        render(
            <Chart
                type="bar"
                data={mockChartData}
            />
        );

        // Wait for chart to load (no title, so wait for canvas)
        await screen.findByRole('img', { hidden: true });
        expect(screen.queryByText('Sales Chart')).not.toBeInTheDocument();
        expect(MockChart).toHaveBeenCalled();
    });

    it('should handle different chart types', () => {
        const { rerender } = render(
            <Chart type="line" data={mockChartData} />
        );

        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({ type: 'line' })
        );

        rerender(<Chart type="bar" data={mockChartData} />);
        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({ type: 'bar' })
        );

        rerender(<Chart type="pie" data={mockChartData} />);
        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({ type: 'pie' })
        );
    });

    it('should handle data point clicks', () => {
        const onDataPointClick = vi.fn();

        render(
            <Chart
                type="line"
                data={mockChartData}
                onDataPointClick={onDataPointClick}
            />
        );

        // Simulate chart click event
        const chartOptions = MockChart.mock.calls[0][1].options;
        const mockClickEvent = {};
        const mockElements = [{
            datasetIndex: 0,
            index: 1,
            value: 20
        }];

        chartOptions.onClick(mockClickEvent, mockElements);

        expect(onDataPointClick).toHaveBeenCalledWith({
            datasetIndex: 0,
            index: 1,
            value: 20,
            label: 'Feb'
        });
    });

    it('should handle empty data', () => {
        const emptyData = {
            labels: [],
            datasets: []
        };

        render(
            <Chart
                type="line"
                data={emptyData}
            />
        );

        expect(MockChart).toHaveBeenCalled();
    });

    it('should apply custom options', () => {
        const customOptions = {
            responsive: false,
            maintainAspectRatio: true,
            legend: {
                display: false
            }
        };

        render(
            <Chart
                type="line"
                data={mockChartData}
                options={customOptions}
            />
        );

        const chartOptions = MockChart.mock.calls[0][1].options;
        expect(chartOptions.responsive).toBe(false);
        expect(chartOptions.maintainAspectRatio).toBe(true);
        expect(chartOptions.legend.display).toBe(false);
    });

    it('should handle pie chart data formatting', () => {
        const pieData = {
            labels: ['Red', 'Blue', 'Yellow'],
            datasets: [{
                label: 'Colors',
                data: [300, 50, 100]
            }]
        };

        render(
            <Chart
                type="pie"
                data={pieData}
            />
        );

        const chartData = MockChart.mock.calls[0][1].data;
        expect(chartData.labels).toEqual(['Red', 'Blue', 'Yellow']);
        expect(chartData.datasets[0].data).toEqual([300, 50, 100]);
        expect(chartData.datasets[0].backgroundColor).toBeDefined();
    });

    it('should handle doughnut chart', () => {
        render(
            <Chart
                type="doughnut"
                data={mockChartData}
            />
        );

        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({ type: 'doughnut' })
        );
    });

    it('should handle area chart', () => {
        render(
            <Chart
                type="area"
                data={mockChartData}
            />
        );

        expect(MockChart).toHaveBeenCalledWith(
            expect.any(HTMLCanvasElement),
            expect.objectContaining({ type: 'area' })
        );
    });

    it('should apply custom height and width', () => {
        render(
            <Chart
                type="line"
                data={mockChartData}
                height={400}
                width={600}
            />
        );

        const canvas = screen.getByRole('img', { hidden: true });
        expect(canvas).toHaveStyle({ height: '400px', width: '600px' });
    });

    it('should apply custom className', () => {
        render(
            <Chart
                type="line"
                data={mockChartData}
                className="custom-chart-class"
            />
        );

        const container = screen.getByText('').parentElement;
        expect(container).toHaveClass('custom-chart-class');
    });

    it('should destroy chart on unmount', () => {
        const { unmount } = render(
            <Chart
                type="line"
                data={mockChartData}
            />
        );

        unmount();
        expect(mockChart.destroy).toHaveBeenCalled();
    });

    it('should update chart when data changes', () => {
        const { rerender } = render(
            <Chart
                type="line"
                data={mockChartData}
            />
        );

        const newData = {
            labels: ['Jan', 'Feb', 'Mar'],
            datasets: [{
                label: 'Sales',
                data: [5, 10, 15]
            }]
        };

        rerender(
            <Chart
                type="line"
                data={newData}
            />
        );

        expect(mockChart.update).toHaveBeenCalledWith('active');
    });

    it('should handle multiple datasets', () => {
        const multiDatasetData = {
            labels: ['Jan', 'Feb', 'Mar'],
            datasets: [
                {
                    label: 'Sales',
                    data: [10, 20, 15],
                    backgroundColor: '#3B82F6'
                },
                {
                    label: 'Revenue',
                    data: [100, 200, 150],
                    backgroundColor: '#EF4444'
                }
            ]
        };

        render(
            <Chart
                type="line"
                data={multiDatasetData}
            />
        );

        const chartData = MockChart.mock.calls[0][1].data;
        expect(chartData.datasets).toHaveLength(2);
        expect(chartData.datasets[0].label).toBe('Sales');
        expect(chartData.datasets[1].label).toBe('Revenue');
    });

    it('should handle click with no elements', () => {
        const onDataPointClick = vi.fn();

        render(
            <Chart
                type="line"
                data={mockChartData}
                onDataPointClick={onDataPointClick}
            />
        );

        const chartOptions = MockChart.mock.calls[0][1].options;
        chartOptions.onClick({}, []);

        expect(onDataPointClick).not.toHaveBeenCalled();
    });

    it('should handle click without callback', () => {
        render(
            <Chart
                type="line"
                data={mockChartData}
            />
        );

        const chartOptions = MockChart.mock.calls[0][1].options;

        // Should not throw error
        expect(() => {
            chartOptions.onClick({}, [{ datasetIndex: 0, index: 0 }]);
        }).not.toThrow();
    });
});
