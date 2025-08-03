import React, { useEffect, useRef, useState } from 'react';

/**
 * Advanced Chart Component
 *
 * Supports multiple chart types for data visualization in manifests.
 * Includes line, bar, pie, and area charts with real-time updates.
 */

export interface ChartData {
    labels: string[];
    datasets: Array<{
        label: string;
        data: number[];
        backgroundColor?: string;
        borderColor?: string;
        fill?: boolean;
    }>;
}

export interface ChartProps {
    type: 'line' | 'bar' | 'pie' | 'area' | 'doughnut';
    data: ChartData;
    title?: string;
    height?: number;
    width?: number;
    options?: {
        responsive?: boolean;
        maintainAspectRatio?: boolean;
        animation?: boolean;
        legend?: {
            display?: boolean;
            position?: 'top' | 'bottom' | 'left' | 'right';
        };
        scales?: {
            y?: {
                beginAtZero?: boolean;
                grid?: {
                    display?: boolean;
                };
            };
            x?: {
                grid?: {
                    display?: boolean;
                };
            };
        };
    };
    className?: string;
    onDataPointClick?: (dataPoint: any) => void;
}

const Chart: React.FC<ChartProps> = ({
    type,
    data,
    title,
    height = 300,
    width = 400,
    options = {},
    className = '',
    onDataPointClick
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [chartInstance, setChartInstance] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Default chart options
    const defaultOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
            duration: 1000,
            easing: 'easeInOutQuart'
        },
        legend: {
            display: true,
            position: 'top' as const
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    display: true
                }
            },
            x: {
                grid: {
                    display: true
                }
            }
        },
        ...options
    };

    // Generate colors for datasets
    const generateColors = (count: number): string[] => {
        const colors = [
            '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
            '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
        ];

        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(colors[i % colors.length]);
        }
        return result;
    };

    // Prepare chart data with colors
    const prepareChartData = (): any => {
        const colors = generateColors(data.datasets.length);

        if (type === 'pie' || type === 'doughnut') {
            return {
                labels: data.labels,
                datasets: [{
                    data: data.datasets[0]?.data || [],
                    backgroundColor: colors,
                    borderColor: colors.map(color => color + '80'),
                    borderWidth: 2
                }]
            };
        }

        return {
            labels: data.labels,
            datasets: data.datasets.map((dataset, index) => ({
                ...dataset,
                backgroundColor: dataset.backgroundColor || colors[index] + '20',
                borderColor: dataset.borderColor || colors[index],
                fill: dataset.fill || false,
                tension: 0.4
            }))
        };
    };

    // Initialize chart
    useEffect(() => {
        if (!canvasRef.current) return;

        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        // Destroy existing chart
        if (chartInstance) {
            chartInstance.destroy();
        }

        // Create new chart
        const newChart = new (window as any).Chart(ctx, {
            type,
            data: prepareChartData(),
            options: {
                ...defaultOptions,
                onClick: (event: any, elements: any[]) => {
                    if (elements.length > 0 && onDataPointClick) {
                        const element = elements[0];
                        const dataPoint = {
                            datasetIndex: element.datasetIndex,
                            index: element.index,
                            value: data.datasets[element.datasetIndex]?.data[element.index],
                            label: data.labels[element.index]
                        };
                        onDataPointClick(dataPoint);
                    }
                }
            }
        });

        setChartInstance(newChart);
        setIsLoading(false);

        return () => {
            if (newChart) {
                newChart.destroy();
            }
        };
    }, [type, data, options]);

    // Update chart when data changes
    useEffect(() => {
        if (chartInstance && data) {
            chartInstance.data = prepareChartData();
            chartInstance.update('active');
        }
    }, [data, chartInstance]);

    // Loading state
    if (isLoading) {
        return (
            <div className={`flex items-center justify-center bg-gray-50 rounded-lg ${className}`} style={{ height, width }}>
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-600">Loading chart...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
            {title && (
                <div className="px-4 py-3 border-b">
                    <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                </div>
            )}
            <div className="p-4">
                <canvas
                    ref={canvasRef}
                    style={{ height, width }}
                    className="w-full"
                />
            </div>
        </div>
    );
};

export default Chart;
