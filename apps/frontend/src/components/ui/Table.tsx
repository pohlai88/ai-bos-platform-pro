import React, { useState, useMemo } from 'react';

/**
 * Advanced Table Component
 *
 * Supports sorting, filtering, pagination, and row selection.
 * Perfect for displaying data in manifest-driven dashboards.
 */

export interface TableColumn {
    key: string;
    label: string;
    sortable?: boolean;
    filterable?: boolean;
    width?: string;
    render?: (value: any, row: any) => React.ReactNode;
}

export interface TableProps {
    columns: TableColumn[];
    data: any[];
    title?: string;
    sortable?: boolean;
    filterable?: boolean;
    pagination?: boolean;
    selectable?: boolean;
    pageSize?: number;
    className?: string;
    onRowClick?: (row: any) => void;
    onSelectionChange?: (selectedRows: any[]) => void;
    onSort?: (key: string, direction: 'asc' | 'desc') => void;
    onFilter?: (filters: Record<string, string>) => void;
}

const Table: React.FC<TableProps> = ({
    columns,
    data,
    title,
    sortable = true,
    filterable = true,
    pagination = true,
    selectable = false,
    pageSize = 10,
    className = '',
    onRowClick,
    onSelectionChange,
    onSort,
    onFilter
}) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());

    // Process data with sorting and filtering
    const processedData = useMemo(() => {
        let result = [...data];

        // Apply filters
        if (filterable && Object.keys(filters).length > 0) {
            result = result.filter(row => {
                return Object.entries(filters).every(([key, value]) => {
                    if (!value) return true;
                    const cellValue = row[key];
                    return cellValue?.toString().toLowerCase().includes(value.toLowerCase());
                });
            });
        }

        // Apply sorting
        if (sortable && sortConfig) {
            result.sort((a, b) => {
                const aValue = a[sortConfig.key];
                const bValue = b[sortConfig.key];

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }

        return result;
    }, [data, sortConfig, filters, sortable, filterable]);

    // Pagination
    const totalPages = Math.ceil(processedData.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedData = processedData.slice(startIndex, endIndex);

    // Handle sorting
    const handleSort = (key: string) => {
        if (!sortable) return;

        const direction = sortConfig?.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
        const newSortConfig = { key, direction };

        setSortConfig(newSortConfig);
        onSort?.(key, direction);
    };

    // Handle filtering
    const handleFilter = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        setCurrentPage(1); // Reset to first page when filtering
        onFilter?.(newFilters);
    };

    // Handle row selection
    const handleRowSelection = (rowId: string, checked: boolean) => {
        const newSelectedRows = new Set(selectedRows);
        if (checked) {
            newSelectedRows.add(rowId);
        } else {
            newSelectedRows.delete(rowId);
        }
        setSelectedRows(newSelectedRows);

        const selectedData = processedData.filter(row => newSelectedRows.has(row.id || row.key));
        onSelectionChange?.(selectedData);
    };

    // Handle select all
    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            const allIds = paginatedData.map(row => row.id || row.key);
            setSelectedRows(new Set(allIds));
            onSelectionChange?.(paginatedData);
        } else {
            setSelectedRows(new Set());
            onSelectionChange?.([]);
        }
    };

    // Get sort icon
    const getSortIcon = (key: string) => {
        if (!sortable) return null;

        if (sortConfig?.key === key) {
            return sortConfig.direction === 'asc' ? '↑' : '↓';
        }
        return '↕';
    };

    return (
        <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
            {title && (
                <div className="px-6 py-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                </div>
            )}

            {/* Filters */}
            {filterable && (
                <div className="px-6 py-3 border-b bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {columns.filter(col => col.filterable !== false).map(column => (
                            <div key={column.key}>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Filter {column.label}
                                </label>
                                <input
                                    type="text"
                                    value={filters[column.key] || ''}
                                    onChange={(e) => handleFilter(column.key, e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder={`Filter ${column.label}...`}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {selectable && (
                                <th className="px-6 py-3 text-left">
                                    <input
                                        type="checkbox"
                                        checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                </th>
                            )}
                            {columns.map(column => (
                                <th
                                    key={column.key}
                                    className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${column.sortable !== false && sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                                        }`}
                                    onClick={() => column.sortable !== false && handleSort(column.key)}
                                    style={{ width: column.width }}
                                >
                                    <div className="flex items-center space-x-1">
                                        <span>{column.label}</span>
                                        {column.sortable !== false && sortable && (
                                            <span className="text-gray-400">{getSortIcon(column.key)}</span>
                                        )}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {paginatedData.map((row, index) => (
                            <tr
                                key={row.id || row.key || index}
                                className={`hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                                onClick={() => onRowClick?.(row)}
                            >
                                {selectable && (
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <input
                                            type="checkbox"
                                            checked={selectedRows.has(row.id || row.key)}
                                            onChange={(e) => handleRowSelection(row.id || row.key, e.target.checked)}
                                            onClick={(e) => e.stopPropagation()}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                    </td>
                                )}
                                {columns.map(column => (
                                    <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {column.render ? column.render(row[column.key], row) : row[column.key]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination && totalPages > 1 && (
                <div className="px-6 py-3 border-t bg-gray-50">
                    <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-700">
                            Showing {startIndex + 1} to {Math.min(endIndex, processedData.length)} of {processedData.length} results
                        </div>
                        <div className="flex space-x-2">
                            <button
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Previous
                            </button>

                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                const page = i + 1;
                                return (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`px-3 py-1 text-sm border rounded-md ${currentPage === page
                                                ? 'bg-blue-500 text-white border-blue-500'
                                                : 'border-gray-300 hover:bg-gray-50'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                );
                            })}

                            <button
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Empty state */}
            {processedData.length === 0 && (
                <div className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No data found</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {Object.keys(filters).length > 0 ? 'Try adjusting your filters.' : 'No data available.'}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Table;
