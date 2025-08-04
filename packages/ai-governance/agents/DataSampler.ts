import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';
import { AIAgent, DatabaseManifest, DataSample } from '../types/governance.types';
import { AuditLogger } from './AuditLogger';

export class DataSampler implements AIAgent {
  private supabase: SupabaseClient<Database>;
  private auditLogger: AuditLogger;
  private manifest: DatabaseManifest;
  private confidenceScore: number = 0.92;
  private sampleSize: number = 100; // Number of rows to sample
  private maxSampleSize: number = 1000; // Maximum sample size for large tables

  constructor(supabase: SupabaseClient<Database>, auditLogger: AuditLogger) {
    this.supabase = supabase;
    this.auditLogger = auditLogger;
  }

  async initialize(manifest: DatabaseManifest): Promise<void> {
    this.manifest = manifest;
    await this.auditLogger.log('data_sampler_initialized', {
      agent_type: this.getAgentType(),
      manifest_version: manifest.version,
      sample_size: this.sampleSize,
      timestamp: new Date().toISOString(),
    });
  }

  async runShadowMode(): Promise<DataSample[]> {
    const samples: DataSample[] = [];

    try {
      // Get all tables for sampling
      const { data: tables, error } = await this.supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public');

      if (error) {
        throw new Error(`Failed to get tables: ${error.message}`);
      }

      // Sample data from each table
      for (const table of tables || []) {
        const tableSamples = await this.sampleTableData(table.table_name);
        samples.push(...tableSamples);
      }

      await this.auditLogger.log('data_sampler_shadow_mode', {
        agent_type: this.getAgentType(),
        tables_sampled: (tables || []).length,
        total_samples: samples.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await this.auditLogger.log('data_sampler_error', {
        agent_type: this.getAgentType(),
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return samples;
  }

  async handleDatabaseChange(payload: any): Promise<void> {
    // Trigger resampling on significant data changes
    if (payload.eventType === 'BULK_INSERT' || payload.eventType === 'DATA_MIGRATION') {
      await this.resampleTable(payload.table);
    }
  }

  getAgentType(): string {
    return 'data_sampler';
  }

  getConfidenceScore(): number {
    return this.confidenceScore;
  }

  // Core Sampling Methods
  async sampleTableData(tableName: string): Promise<DataSample[]> {
    const samples: DataSample[] = [];

    try {
      // Get table columns
      const { data: columns, error } = await this.supabase
        .from('information_schema.columns')
        .select('column_name, data_type')
        .eq('table_schema', 'public')
        .eq('table_name', tableName);

      if (error) {
        throw new Error(`Failed to get columns for table ${tableName}: ${error.message}`);
      }

      // Sample each column
      for (const column of columns || []) {
        const sample = await this.sampleColumn(tableName, column.column_name, column.data_type);
        if (sample) {
          samples.push(sample);
        }
      }
    } catch (error) {
      await this.auditLogger.log('table_sampling_error', {
        table_name: tableName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return samples;
  }

  async sampleColumn(
    tableName: string,
    columnName: string,
    dataType: string
  ): Promise<DataSample | null> {
    try {
      // Use RLS-secured sampling view or direct sampling with limits
      const { data, error } = await this.supabase
        .from(tableName)
        .select(columnName)
        .limit(this.sampleSize)
        .not(columnName, 'is', null);

      if (error) {
        // If direct sampling fails, try with a different approach
        return await this.sampleColumnAlternative(tableName, columnName, dataType);
      }

      const sampleData = (data || []).map((row) => row[columnName]);

      // Analyze the sample data
      const analysis = this.analyzeSampleData(sampleData, dataType);

      return {
        tableName,
        columnName,
        sampleData,
        dataType,
        nonAtomicValues: analysis.nonAtomicValues,
        transitiveDependencies: analysis.transitiveDependencies,
        distributionSkew: analysis.distributionSkew,
      };
    } catch (error) {
      await this.auditLogger.log('column_sampling_error', {
        table_name: tableName,
        column_name: columnName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return null;
    }
  }

  async detectNonAtomicValues(tableName: string, columnName: string): Promise<number> {
    try {
      // Check for common non-atomic patterns
      const patterns = [
        { pattern: ',', description: 'comma-separated values' },
        { pattern: ';', description: 'semicolon-separated values' },
        { pattern: '|', description: 'pipe-separated values' },
        { pattern: '\t', description: 'tab-separated values' },
        { pattern: '\\n', description: 'newline-separated values' },
      ];

      let nonAtomicCount = 0;

      for (const { pattern } of patterns) {
        const { count, error } = await this.supabase
          .from(tableName)
          .select(columnName, { count: 'exact', head: true })
          .like(columnName, `%${pattern}%`);

        if (!error && count) {
          nonAtomicCount += count;
        }
      }

      return nonAtomicCount;
    } catch (error) {
      await this.auditLogger.log('non_atomic_detection_error', {
        table_name: tableName,
        column_name: columnName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  async detectTransitiveDependencies(tableName: string, columnName: string): Promise<number> {
    try {
      // Look for columns that might have transitive dependencies
      // This is a simplified check - in a real implementation, you'd analyze actual relationships

      const dependencyPatterns = [
        { suffix: '_name', description: 'name fields' },
        { suffix: '_description', description: 'description fields' },
        { suffix: '_category', description: 'category fields' },
        { suffix: '_type', description: 'type fields' },
      ];

      let dependencyCount = 0;

      for (const { suffix } of dependencyPatterns) {
        if (columnName.endsWith(suffix)) {
          // Check if there are other columns that might be functionally dependent
          const { data: columns, error } = await this.supabase
            .from('information_schema.columns')
            .select('column_name')
            .eq('table_schema', 'public')
            .eq('table_name', tableName)
            .like('column_name', `%${suffix.replace('_', '')}%`);

          if (!error && columns && columns.length > 1) {
            dependencyCount += columns.length - 1;
          }
        }
      }

      return dependencyCount;
    } catch (error) {
      await this.auditLogger.log('transitive_dependency_detection_error', {
        table_name: tableName,
        column_name: columnName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  async calculateDistributionSkew(tableName: string, columnName: string): Promise<number> {
    try {
      // Calculate value distribution to identify skew
      const { data, error } = await this.supabase
        .from(tableName)
        .select(columnName)
        .limit(this.maxSampleSize);

      if (error || !data) {
        return 0;
      }

      const values = data.map((row) => row[columnName]).filter((val) => val !== null);
      const valueCounts = new Map<string, number>();

      // Count occurrences of each value
      for (const value of values) {
        const key = String(value);
        valueCounts.set(key, (valueCounts.get(key) || 0) + 1);
      }

      if (valueCounts.size === 0) return 0;

      // Calculate skew using coefficient of variation
      const counts = Array.from(valueCounts.values());
      const mean = counts.reduce((sum, count) => sum + count, 0) / counts.length;
      const variance =
        counts.reduce((sum, count) => sum + Math.pow(count - mean, 2), 0) / counts.length;
      const stdDev = Math.sqrt(variance);

      return mean > 0 ? stdDev / mean : 0;
    } catch (error) {
      await this.auditLogger.log('distribution_skew_calculation_error', {
        table_name: tableName,
        column_name: columnName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  // Private Methods
  private analyzeSampleData(
    sampleData: any[],
    dataType: string
  ): {
    nonAtomicValues: number;
    transitiveDependencies: number;
    distributionSkew: number;
  } {
    let nonAtomicValues = 0;
    let transitiveDependencies = 0;
    let distributionSkew = 0;

    // Check for non-atomic values
    for (const value of sampleData) {
      if (typeof value === 'string') {
        if (
          value.includes(',') ||
          value.includes(';') ||
          value.includes('|') ||
          value.includes('\t')
        ) {
          nonAtomicValues++;
        }
      }
    }

    // Calculate distribution skew
    const valueCounts = new Map<string, number>();
    for (const value of sampleData) {
      const key = String(value);
      valueCounts.set(key, (valueCounts.get(key) || 0) + 1);
    }

    if (valueCounts.size > 0) {
      const counts = Array.from(valueCounts.values());
      const mean = counts.reduce((sum, count) => sum + count, 0) / counts.length;
      const variance =
        counts.reduce((sum, count) => sum + Math.pow(count - mean, 2), 0) / counts.length;
      const stdDev = Math.sqrt(variance);
      distributionSkew = mean > 0 ? stdDev / mean : 0;
    }

    return {
      nonAtomicValues,
      transitiveDependencies,
      distributionSkew,
    };
  }

  private async sampleColumnAlternative(
    tableName: string,
    columnName: string,
    dataType: string
  ): Promise<DataSample | null> {
    try {
      // Alternative sampling method using random sampling
      const { data, error } = await this.supabase.rpc('sample_column_data', {
        table_name: tableName,
        column_name: columnName,
        sample_size: this.sampleSize,
      });

      if (error) {
        // Fallback to basic sampling
        return await this.basicColumnSampling(tableName, columnName, dataType);
      }

      const sampleData = (data || []).map((row) => row[columnName]);
      const analysis = this.analyzeSampleData(sampleData, dataType);

      return {
        tableName,
        columnName,
        sampleData,
        dataType,
        nonAtomicValues: analysis.nonAtomicValues,
        transitiveDependencies: analysis.transitiveDependencies,
        distributionSkew: analysis.distributionSkew,
      };
    } catch (error) {
      return await this.basicColumnSampling(tableName, columnName, dataType);
    }
  }

  private async basicColumnSampling(
    tableName: string,
    columnName: string,
    dataType: string
  ): Promise<DataSample | null> {
    try {
      // Basic sampling with offset
      const { data, error } = await this.supabase
        .from(tableName)
        .select(columnName)
        .range(0, this.sampleSize - 1);

      if (error) {
        return null;
      }

      const sampleData = (data || []).map((row) => row[columnName]);
      const analysis = this.analyzeSampleData(sampleData, dataType);

      return {
        tableName,
        columnName,
        sampleData,
        dataType,
        nonAtomicValues: analysis.nonAtomicValues,
        transitiveDependencies: analysis.transitiveDependencies,
        distributionSkew: analysis.distributionSkew,
      };
    } catch (error) {
      return null;
    }
  }

  private async resampleTable(tableName: string): Promise<void> {
    try {
      const samples = await this.sampleTableData(tableName);

      await this.auditLogger.log('table_resampled', {
        table_name: tableName,
        samples_count: samples.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await this.auditLogger.log('table_resampling_error', {
        table_name: tableName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
