import { SchemaChange, SQLStatement, SchemaTest } from '../types/governance.types';

export class SQLGenerator {
  private static readonly RISK_LEVELS = {
    LOW: ['add_column', 'create_index'],
    MEDIUM: ['alter_table', 'modify_column'],
    HIGH: ['drop_column', 'drop_table', 'drop_index'],
  };

  /**
   * Generate SQL statement for a schema change
   */
  static generateSQL(change: SchemaChange): SQLStatement {
    const statement = this.buildStatement(change);
    const rollbackStatement = this.buildRollbackStatement(change);
    const riskLevel = this.assessRiskLevel(change.type);
    const estimatedTime = this.estimateExecutionTime(change);

    return {
      type: this.mapChangeTypeToSQLType(change.type),
      statement,
      rollbackStatement,
      estimatedExecutionTime: estimatedTime,
      riskLevel,
    };
  }

  /**
   * Generate test cases for a schema change
   */
  static generateTests(change: SchemaChange): SchemaTest[] {
    const tests: SchemaTest[] = [];

    switch (change.type) {
      case 'add_column':
        tests.push(
          {
            testName: `test_column_exists_${change.column_name}`,
            testQuery: `SELECT column_name FROM information_schema.columns WHERE table_name = '${change.table_name}' AND column_name = '${change.column_name}'`,
            expectedResult: [{ column_name: change.column_name }],
            description: `Verify that column ${change.column_name} exists in table ${change.table_name}`,
            critical: true,
          },
          {
            testName: `test_column_data_type_${change.column_name}`,
            testQuery: `SELECT data_type FROM information_schema.columns WHERE table_name = '${change.table_name}' AND column_name = '${change.column_name}'`,
            expectedResult: [{ data_type: change.data_type }],
            description: `Verify that column ${change.column_name} has correct data type ${change.data_type}`,
            critical: true,
          }
        );
        break;

      case 'alter_table':
        tests.push({
          testName: `test_table_structure_${change.table_name}`,
          testQuery: `SELECT COUNT(*) as column_count FROM information_schema.columns WHERE table_name = '${change.table_name}'`,
          expectedResult: [{ column_count: '>0' }], // Will be validated as "greater than 0"
          description: `Verify that table ${change.table_name} still has columns after alteration`,
          critical: true,
        });
        break;

      case 'create_index':
        tests.push({
          testName: `test_index_exists_${change.column_name}`,
          testQuery: `SELECT indexname FROM pg_indexes WHERE tablename = '${change.table_name}' AND indexname LIKE '%${change.column_name}%'`,
          expectedResult: [{ indexname: 'not_empty' }], // Will be validated as "not empty"
          description: `Verify that index exists for column ${change.column_name}`,
          critical: true,
        });
        break;

      case 'drop_column':
        tests.push({
          testName: `test_column_removed_${change.column_name}`,
          testQuery: `SELECT column_name FROM information_schema.columns WHERE table_name = '${change.table_name}' AND column_name = '${change.column_name}'`,
          expectedResult: [],
          description: `Verify that column ${change.column_name} has been removed from table ${change.table_name}`,
          critical: true,
        });
        break;
    }

    // Add constraint tests if constraints are specified
    if (change.constraints && change.constraints.length > 0) {
      tests.push({
        testName: `test_constraints_${change.table_name}_${change.column_name}`,
        testQuery: `SELECT constraint_name FROM information_schema.table_constraints WHERE table_name = '${change.table_name}'`,
        expectedResult: [{ constraint_name: 'not_empty' }],
        description: `Verify that constraints are properly applied to table ${change.table_name}`,
        critical: true,
      });
    }

    return tests;
  }

  /**
   * Generate rollback plan for a schema change
   */
  static generateRollbackPlan(change: SchemaChange): {
    sqlStatement: string;
    riskAssessment: string;
    estimatedDowntime: number;
  } {
    const rollbackSQL = this.buildRollbackStatement(change);
    const riskAssessment = this.assessRollbackRisk(change);
    const estimatedDowntime = this.estimateRollbackTime(change);

    return {
      sqlStatement: rollbackSQL,
      riskAssessment,
      estimatedDowntime,
    };
  }

  // Private Methods
  private static buildStatement(change: SchemaChange): string {
    switch (change.type) {
      case 'add_column':
        return this.buildAddColumnStatement(change);
      case 'alter_table':
        return this.buildAlterTableStatement(change);
      case 'create_index':
        return this.buildCreateIndexStatement(change);
      case 'drop_column':
        return this.buildDropColumnStatement(change);
      case 'modify_column':
        return this.buildModifyColumnStatement(change);
      default:
        throw new Error(`Unsupported change type: ${change.type}`);
    }
  }

  private static buildAddColumnStatement(change: SchemaChange): string {
    let statement = `ALTER TABLE ${change.table_name} ADD COLUMN ${change.column_name} ${change.data_type}`;

    if (change.constraints && change.constraints.length > 0) {
      statement += ` ${change.constraints.join(' ')}`;
    }

    return statement + ';';
  }

  private static buildAlterTableStatement(change: SchemaChange): string {
    // Generic alter table statement - would need more context for specific alterations
    return `-- ALTER TABLE ${change.table_name} [specific alterations based on change description]`;
  }

  private static buildCreateIndexStatement(change: SchemaChange): string {
    const indexName = `idx_${change.table_name}_${change.column_name}`;
    return `CREATE INDEX ${indexName} ON ${change.table_name} (${change.column_name});`;
  }

  private static buildDropColumnStatement(change: SchemaChange): string {
    return `ALTER TABLE ${change.table_name} DROP COLUMN ${change.column_name};`;
  }

  private static buildModifyColumnStatement(change: SchemaChange): string {
    return `ALTER TABLE ${change.table_name} ALTER COLUMN ${change.column_name} TYPE ${change.data_type};`;
  }

  private static buildRollbackStatement(change: SchemaChange): string {
    switch (change.type) {
      case 'add_column':
        return `ALTER TABLE ${change.table_name} DROP COLUMN ${change.column_name};`;
      case 'drop_column':
        // Rollback for drop column would require recreating the column with original definition
        return `-- ROLLBACK: Recreate column ${change.column_name} with original definition`;
      case 'create_index':
        const indexName = `idx_${change.table_name}_${change.column_name}`;
        return `DROP INDEX ${indexName};`;
      case 'drop_index':
        return `-- ROLLBACK: Recreate index for ${change.column_name}`;
      case 'alter_table':
        return `-- ROLLBACK: Revert table alterations for ${change.table_name}`;
      case 'modify_column':
        return `-- ROLLBACK: Revert column type change for ${change.column_name}`;
      default:
        return `-- ROLLBACK: Manual intervention required for ${change.type}`;
    }
  }

  private static assessRiskLevel(changeType: string): 'low' | 'medium' | 'high' {
    if (this.RISK_LEVELS.LOW.includes(changeType)) return 'low';
    if (this.RISK_LEVELS.MEDIUM.includes(changeType)) return 'medium';
    if (this.RISK_LEVELS.HIGH.includes(changeType)) return 'high';
    return 'medium'; // Default to medium risk
  }

  private static estimateExecutionTime(change: SchemaChange): number {
    // Estimated execution time in milliseconds
    switch (change.type) {
      case 'add_column':
        return 1000; // 1 second
      case 'create_index':
        return 5000; // 5 seconds
      case 'drop_column':
        return 2000; // 2 seconds
      case 'alter_table':
        return 3000; // 3 seconds
      case 'modify_column':
        return 4000; // 4 seconds
      default:
        return 2000; // Default 2 seconds
    }
  }

  private static mapChangeTypeToSQLType(
    changeType: string
  ): 'ALTER_TABLE' | 'CREATE_INDEX' | 'CREATE_TABLE' | 'DROP_COLUMN' | 'ADD_CONSTRAINT' {
    switch (changeType) {
      case 'add_column':
      case 'alter_table':
      case 'modify_column':
        return 'ALTER_TABLE';
      case 'create_index':
        return 'CREATE_INDEX';
      case 'drop_column':
        return 'DROP_COLUMN';
      case 'create_table':
        return 'CREATE_TABLE';
      default:
        return 'ALTER_TABLE';
    }
  }

  private static assessRollbackRisk(change: SchemaChange): string {
    switch (change.type) {
      case 'add_column':
        return 'Low risk - column can be safely dropped';
      case 'drop_column':
        return 'High risk - data loss if column contained important data';
      case 'create_index':
        return 'Low risk - index can be safely dropped';
      case 'drop_index':
        return 'Medium risk - performance impact until index is recreated';
      case 'alter_table':
        return 'Medium risk - depends on specific alterations';
      case 'modify_column':
        return 'High risk - data type changes may cause data loss';
      default:
        return 'Unknown risk level';
    }
  }

  private static estimateRollbackTime(change: SchemaChange): number {
    // Estimated rollback time in milliseconds
    switch (change.type) {
      case 'add_column':
        return 500; // 0.5 seconds
      case 'create_index':
        return 1000; // 1 second
      case 'drop_column':
        return 1000; // 1 second
      case 'alter_table':
        return 2000; // 2 seconds
      case 'modify_column':
        return 3000; // 3 seconds
      default:
        return 1500; // Default 1.5 seconds
    }
  }
}
