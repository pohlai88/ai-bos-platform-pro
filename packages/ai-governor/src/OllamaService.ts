// Ollama Service for AI-BOS
import { AIModel, Query, Response } from './types';

export interface OllamaRequest {
    model: string;
    prompt: string;
    stream?: boolean;
    options?: {
        temperature?: number;
        top_p?: number;
        top_k?: number;
        repeat_penalty?: number;
        seed?: number;
        num_predict?: number;
        stop?: string[];
    };
}

export interface OllamaResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
    context?: number[];
    total_duration?: number;
    load_duration?: number;
    prompt_eval_duration?: number;
    eval_duration?: number;
    eval_count?: number;
}

export interface OllamaModelInfo {
    name: string;
    modified_at: string;
    size: number;
    digest: string;
    details: {
        format: string;
        family: string;
        families?: string[];
        parameter_size: string;
        quantization_level: string;
    };
}

export class OllamaService {
    private baseUrl: string;
    private defaultOptions: OllamaRequest['options'];

    constructor(baseUrl: string = 'http://localhost:11434', defaultOptions?: OllamaRequest['options']) {
        this.baseUrl = baseUrl;
        this.defaultOptions = {
            temperature: 0.7,
            top_p: 0.9,
            top_k: 40,
            repeat_penalty: 1.1,
            ...defaultOptions,
        };
    }

    // Health check
    async isAvailable(): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            return response.ok;
        } catch {
            return false;
        }
    }

    // Get available models
    async getAvailableModels(): Promise<OllamaModelInfo[]> {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.status}`);
            }
            const data = await response.json();
            return data.models || [];
        } catch (error) {
            console.error('Error fetching Ollama models:', error);
            return [];
        }
    }

    // Generate response from Ollama model
    async generateResponse(
        query: Query,
        model: AIModel,
        options?: OllamaRequest['options']
    ): Promise<Response> {
        const startTime = Date.now();

        // Check if model is available
        const availableModels = await this.getAvailableModels();
        const isModelAvailable = availableModels.some(m => m.name === model.id);

        if (!isModelAvailable) {
            throw new Error(`Ollama model '${model.id}' is not installed. Please run: ${model.metadata?.['installationCommand']}`);
        }

        // Prepare request
        const request: OllamaRequest = {
            model: model.id,
            prompt: query.text,
            stream: false,
            options: {
                ...this.defaultOptions,
                ...options,
            },
        };

        try {
            const response = await fetch(`${this.baseUrl}/api/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(request),
            });

            if (!response.ok) {
                throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
            }

            const ollamaResponse: OllamaResponse = await response.json();
            const processingTime = Date.now() - startTime;

            // Estimate token usage (rough approximation)
            const inputTokens = Math.ceil(query.text.length / 4);
            const outputTokens = Math.ceil(ollamaResponse.response.length / 4);

            // Create AI-BOS response
            const aiBOSResponse: Response = {
                id: `ollama_response_${Date.now()}`,
                content: ollamaResponse.response,
                confidence: 0.9, // Default confidence for local models
                model: model.id,
                processingTime,
                tokensUsed: {
                    inputTokens,
                    outputTokens,
                    totalTokens: inputTokens + outputTokens,
                    model: model.id,
                },
                cost: {
                    inputCost: 0, // Free for local models
                    outputCost: 0,
                    totalCost: 0,
                    currency: 'USD',
                    model: model.id,
                    timestamp: new Date(),
                },
                metadata: {
                    provider: 'Ollama',
                    deploymentType: 'local',
                    responseTime: processingTime,
                    modelInfo: {
                        name: model.name,
                        version: model.version,
                        capabilities: model.capabilities,
                    },
                },
            };

            return aiBOSResponse;
        } catch (error) {
            throw new Error(`Ollama generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Stream response from Ollama model
    async *generateStreamResponse(
        query: Query,
        model: AIModel,
        options?: OllamaRequest['options']
    ): AsyncGenerator<string> {
        // Check if model is available
        const availableModels = await this.getAvailableModels();
        const isModelAvailable = availableModels.some(m => m.name === model.id);

        if (!isModelAvailable) {
            throw new Error(`Ollama model '${model.id}' is not installed. Please run: ${model.metadata?.['installationCommand']}`);
        }

        // Prepare streaming request
        const request: OllamaRequest = {
            model: model.id,
            prompt: query.text,
            stream: true,
            options: {
                ...this.defaultOptions,
                ...options,
            },
        };

        try {
            const response = await fetch(`${this.baseUrl}/api/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(request),
            });

            if (!response.ok) {
                throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
            }

            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error('Failed to get response reader');
            }

            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim());

                for (const line of lines) {
                    try {
                        const data: OllamaResponse = JSON.parse(line);
                        if (data.response) {
                            yield data.response;
                        }
                        if (data.done) {
                            return;
                        }
                    } catch (parseError) {
                        // Skip invalid JSON lines
                        continue;
                    }
                }
            }
        } catch (error) {
            throw new Error(`Ollama streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Install model
    async installModel(modelName: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/api/pull`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: modelName }),
            });

            if (!response.ok) {
                throw new Error(`Failed to install model: ${response.status} ${response.statusText}`);
            }

            // Wait for installation to complete
            const reader = response.body?.getReader();
            if (reader) {
                const decoder = new TextDecoder();
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n').filter(line => line.trim());

                    for (const line of lines) {
                        try {
                            const data = JSON.parse(line);
                            if (data.status === 'success') {
                                return { success: true };
                            }
                        } catch {
                            // Skip invalid JSON
                            continue;
                        }
                    }
                }
            }

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `Installation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    // Remove model
    async removeModel(modelName: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/api/delete`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: modelName }),
            });

            if (!response.ok) {
                throw new Error(`Failed to remove model: ${response.status} ${response.statusText}`);
            }

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `Removal failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    // Get model information
    async getModelInfo(modelName: string): Promise<OllamaModelInfo | null> {
        try {
            const availableModels = await this.getAvailableModels();
            return availableModels.find(m => m.name === modelName) || null;
        } catch (error) {
            console.error('Error getting model info:', error);
            return null;
        }
    }

    // Estimate response time and resource usage
    async estimateResponseMetrics(
        query: Query,
        model: AIModel
    ): Promise<{
        estimatedTokens: number;
        estimatedTime: number;
        estimatedMemory: number;
    }> {
        const inputTokens = Math.ceil(query.text.length / 4);
        const estimatedOutputTokens = Math.ceil(inputTokens * 0.5);

        // Rough estimates based on model size and complexity
        const modelSize = model.metadata?.['modelSize'] || '7B';
        const baseTime = modelSize === '7B' ? 100 : modelSize === '13B' ? 200 : 300;
        const estimatedTime = baseTime + (inputTokens + estimatedOutputTokens) * 2;

        const estimatedMemory = modelSize === '7B' ? 8 : modelSize === '13B' ? 16 : 32;

        return {
            estimatedTokens: inputTokens + estimatedOutputTokens,
            estimatedTime,
            estimatedMemory,
        };
    }
}
