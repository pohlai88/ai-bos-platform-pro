import React, { useState, useEffect } from 'react';

/**
 * Advanced Form Component
 *
 * Supports dynamic form fields, validation, and form state management.
 * Perfect for creating complex forms in manifest-driven dashboards.
 */

export interface FormField {
    name: string;
    label: string;
    type: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file';
    placeholder?: string;
    required?: boolean;
    options?: Array<{ value: string; label: string }>;
    validation?: {
        pattern?: RegExp;
        minLength?: number;
        maxLength?: number;
        min?: number;
        max?: number;
        custom?: (value: any) => string | null;
    };
    defaultValue?: any;
    disabled?: boolean;
    className?: string;
}

export interface FormProps {
    fields: FormField[];
    title?: string;
    submitText?: string;
    cancelText?: string;
    className?: string;
    onSubmit?: (data: Record<string, any>) => void;
    onCancel?: () => void;
    initialData?: Record<string, any>;
    loading?: boolean;
    showCancel?: boolean;
}

const Form: React.FC<FormProps> = ({
    fields,
    title,
    submitText = 'Submit',
    cancelText = 'Cancel',
    className = '',
    onSubmit,
    onCancel,
    initialData = {},
    loading = false,
    showCancel = true
}) => {
    const [formData, setFormData] = useState<Record<string, any>>(initialData);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Record<string, boolean>>({});

    // Initialize form data with default values
    useEffect(() => {
        const initialFormData = { ...initialData };
        fields.forEach(field => {
            if (initialFormData[field.name] === undefined && field.defaultValue !== undefined) {
                initialFormData[field.name] = field.defaultValue;
            }
        });
        setFormData(initialFormData);
    }, [fields, initialData]);

    // Validate field
    const validateField = (name: string, value: any): string | null => {
        const field = fields.find(f => f.name === name);
        if (!field) return null;

        // Required validation
        if (field.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
            return `${field.label} is required`;
        }

        // Skip other validations if value is empty and not required
        if (!value && !field.required) return null;

        // Pattern validation
        if (field.validation?.pattern && !field.validation.pattern.test(value)) {
            return `${field.label} format is invalid`;
        }

        // Length validation
        if (typeof value === 'string') {
            if (field.validation?.minLength && value.length < field.validation.minLength) {
                return `${field.label} must be at least ${field.validation.minLength} characters`;
            }
            if (field.validation?.maxLength && value.length > field.validation.maxLength) {
                return `${field.label} must be no more than ${field.validation.maxLength} characters`;
            }
        }

        // Number validation
        if (field.type === 'number' && typeof value === 'number') {
            if (field.validation?.min !== undefined && value < field.validation.min) {
                return `${field.label} must be at least ${field.validation.min}`;
            }
            if (field.validation?.max !== undefined && value > field.validation.max) {
                return `${field.label} must be no more than ${field.validation.max}`;
            }
        }

        // Custom validation
        if (field.validation?.custom) {
            const customError = field.validation.custom(value);
            if (customError) return customError;
        }

        return null;
    };

    // Handle field change
    const handleFieldChange = (name: string, value: any) => {
        setFormData(prev => ({ ...prev, [name]: value }));

        // Validate field if it has been touched
        if (touched[name]) {
            const error = validateField(name, value);
            setErrors(prev => ({ ...prev, [name]: error || '' }));
        }
    };

    // Handle field blur
    const handleFieldBlur = (name: string) => {
        setTouched(prev => ({ ...prev, [name]: true }));
        const error = validateField(name, formData[name]);
        setErrors(prev => ({ ...prev, [name]: error || '' }));
    };

    // Validate all fields
    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};
        let isValid = true;

        fields.forEach(field => {
            const error = validateField(field.name, formData[field.name]);
            if (error) {
                newErrors[field.name] = error;
                isValid = false;
            }
        });

        setErrors(newErrors);
        setTouched(fields.reduce((acc, field) => ({ ...acc, [field.name]: true }), {}));

        return isValid;
    };

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (validateForm()) {
            onSubmit?.(formData);
        }
    };

    // Render field based on type
    const renderField = (field: FormField) => {
        const value = formData[field.name];
        const error = errors[field.name];
        const isTouched = touched[field.name];

        const baseClassName = `w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${error && isTouched ? 'border-red-500' : 'border-gray-300'
            } ${field.className || ''}`;

        switch (field.type) {
            case 'textarea':
                return (
                    <textarea
                        name={field.name}
                        value={value || ''}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        onBlur={() => handleFieldBlur(field.name)}
                        placeholder={field.placeholder}
                        disabled={field.disabled}
                        className={baseClassName}
                        rows={4}
                    />
                );

            case 'select':
                return (
                    <select
                        name={field.name}
                        value={value || ''}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        onBlur={() => handleFieldBlur(field.name)}
                        disabled={field.disabled}
                        className={baseClassName}
                    >
                        <option value="">{field.placeholder || 'Select an option'}</option>
                        {field.options?.map(option => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                );

            case 'checkbox':
                return (
                    <div className="flex items-center">
                        <input
                            type="checkbox"
                            name={field.name}
                            checked={value || false}
                            onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                            onBlur={() => handleFieldBlur(field.name)}
                            disabled={field.disabled}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label className="ml-2 text-sm text-gray-700">{field.label}</label>
                    </div>
                );

            case 'radio':
                return (
                    <div className="space-y-2">
                        {field.options?.map(option => (
                            <div key={option.value} className="flex items-center">
                                <input
                                    type="radio"
                                    name={field.name}
                                    value={option.value}
                                    checked={value === option.value}
                                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                    onBlur={() => handleFieldBlur(field.name)}
                                    disabled={field.disabled}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                />
                                <label className="ml-2 text-sm text-gray-700">{option.label}</label>
                            </div>
                        ))}
                    </div>
                );

            case 'file':
                return (
                    <input
                        type="file"
                        name={field.name}
                        onChange={(e) => handleFieldChange(field.name, e.target.files?.[0])}
                        onBlur={() => handleFieldBlur(field.name)}
                        disabled={field.disabled}
                        className={baseClassName}
                        accept={field.placeholder}
                    />
                );

            default:
                return (
                    <input
                        type={field.type}
                        name={field.name}
                        value={value || ''}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        onBlur={() => handleFieldBlur(field.name)}
                        placeholder={field.placeholder}
                        disabled={field.disabled}
                        className={baseClassName}
                    />
                );
        }
    };

    return (
        <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
            {title && (
                <div className="px-6 py-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {fields.map(field => (
                    <div key={field.name}>
                        {field.type !== 'checkbox' && field.type !== 'radio' && (
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {field.label}
                                {field.required && <span className="text-red-500 ml-1">*</span>}
                            </label>
                        )}

                        {renderField(field)}

                        {errors[field.name] && touched[field.name] && (
                            <p className="mt-1 text-sm text-red-600">{errors[field.name]}</p>
                        )}
                    </div>
                ))}

                <div className="flex justify-end space-x-3 pt-4">
                    {showCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                        >
                            {cancelText}
                        </button>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                        {loading ? (
                            <div className="flex items-center">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                Submitting...
                            </div>
                        ) : (
                            submitText
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Form;
