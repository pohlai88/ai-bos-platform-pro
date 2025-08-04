import { createClient } from '@supabase/supabase-js';
import { SchemaGuardian } from './agents/SchemaGuardian';
import { AuditLogger } from './agents/AuditLogger';
import { Database } from './types/database.types';
import { DatabaseManifest } from './types/governance.types';

/**
 * 🚀 SchemaGuardian 2.0 Enhanced Example
 *
 * This example demonstrates the self-optimizing, data-aware, learning database guardian
 * with all the strategic improvements:
 *
 * 1. 🧬 Learning Loop (AI Self-Tuning Engine)
 * 2. 📊 Schema Benchmark Framework
 * 3. 📁 Real Data Sampling Layer
 * 4. 🔄 Self-Rewriting Proposals (Dry Run SQL Generator)
 * 5. 🛡️ SchemaGuardian + SecurityGuard Integration
 * 6. 🏁 Continuous Auto-Test Framework
 */

async function demonstrateSchemaGuardian2() {
  // Initialize Supabase client
  const supabaseUrl = process.env.SUPABASE_URL!;
  const supabaseKey = process.env.SUPABASE_ANON_KEY!;
  const supabase = createClient<Database>(supabaseUrl, supabaseKey);

  // Initialize audit logger
  const auditLogger = new AuditLogger(supabase);

  // Initialize enhanced SchemaGuardian 2.0
  const schemaGuardian = new SchemaGuardian(supabase, auditLogger);

  // Define comprehensive database manifest
  const manifest: DatabaseManifest = {
    version: '2.0.0',
    name: 'Enhanced SaaS Platform',
    description: 'AI-powered schema governance with learning capabilities',
    ai_governance: {
      enabled: true,
      shadow_mode: true,
      consciousness_enabled: true,
      agents: {
        schema_guardian: {
          enabled: true,
          auto_execute: false, // Manual approval for safety
          confidence_threshold: 0.8,
          consciousness_impact: 0.15,
        },
        learning_memory: {
          enabled: true,
          auto_execute: true,
          confidence_threshold: 0.7,
          consciousness_impact: 0.1,
        },
        schema_benchmark: {
          enabled: true,
          auto_execute: true,
          confidence_threshold: 0.75,
          consciousness_impact: 0.05,
        },
        data_sampler: {
          enabled: true,
          auto_execute: true,
          confidence_threshold: 0.8,
          consciousness_impact: 0.1,
        },
      },
      soft_delete: {
        enabled: true,
        audit_trail: true,
        retention_days: 90,
        consciousness_tracking: true,
      },
    },
    compliance: {
      hipaa: true,
      pci_dss: true,
      sox: false,
      gdpr: true,
      iso27001: true,
    },
    performance: {
      optimization_enabled: true,
      benchmark_thresholds: {
        query_time_ms: 100,
        index_efficiency: 0.85,
        cache_hit_ratio: 0.9,
      },
    },
    security: {
      encryption_enabled: true,
      audit_logging: true,
      access_control: true,
    },
  };

  try {
    console.log('🚀 Initializing SchemaGuardian 2.0...');
    await schemaGuardian.initialize(manifest);
    console.log('✅ SchemaGuardian 2.0 initialized successfully');

    // 🧬 Learning Loop: Record some historical feedback
    console.log('\n🧬 Recording learning feedback...');
    await schemaGuardian.recordFeedback({
      violationType: '2NF',
      recommendationAccepted: true,
      table: 'users',
      column: 'user_profile',
      confidence: 0.85,
      developerFeedback: 'Great suggestion! Normalized user_profile into separate table.',
      implementationResult: 'success',
    });

    await schemaGuardian.recordFeedback({
      violationType: '1NF',
      recommendationAccepted: false,
      table: 'products',
      column: 'tags',
      confidence: 0.75,
      developerFeedback: 'Tags column is intentionally comma-separated for our use case.',
      implementationResult: 'failure',
    });

    // 📊 Run comprehensive shadow mode analysis
    console.log('\n📊 Running enhanced shadow mode analysis...');
    const recommendations = await schemaGuardian.runShadowMode();

    console.log(`\n📈 Analysis Results:`);
    console.log(`- Total recommendations: ${recommendations.length}`);
    console.log(`- Agent confidence score: ${schemaGuardian.getConfidenceScore()}`);

    // 🎯 Process and display enhanced recommendations
    for (const recommendation of recommendations) {
      console.log(`\n🔍 Recommendation: ${recommendation.description}`);
      console.log(`   Table: ${recommendation.table_name}`);
      console.log(`   Type: ${recommendation.type}`);
      console.log(`   Confidence: ${(recommendation.confidence * 100).toFixed(1)}%`);
      console.log(`   Impact Level: ${recommendation.impact_level}`);

      // Display SQL statement if available
      if (recommendation.sqlStatement) {
        console.log(`   SQL: ${recommendation.sqlStatement.statement}`);
        console.log(`   Risk Level: ${recommendation.sqlStatement.riskLevel}`);
        console.log(`   Estimated Time: ${recommendation.sqlStatement.estimatedExecutionTime}ms`);
      }

      // Display tests if available
      if (recommendation.tests && recommendation.tests.length > 0) {
        console.log(`   Tests: ${recommendation.tests.length} test cases generated`);
        for (const test of recommendation.tests.slice(0, 2)) {
          // Show first 2 tests
          console.log(`     - ${test.testName}: ${test.description}`);
        }
      }

      // Display rollback plan if available
      if (recommendation.rollbackPlan) {
        console.log(`   Rollback: ${recommendation.rollbackPlan.riskAssessment}`);
      }

      // Display benchmark impact if available
      if (recommendation.benchmarkImpact) {
        console.log(`   Benchmark Impact:`);
        console.log(
          `     - Normalization: +${recommendation.benchmarkImpact.normalizationScoreChange}%`
        );
        console.log(`     - Compliance: +${recommendation.benchmarkImpact.complianceScoreChange}%`);
        console.log(
          `     - Optimization: +${recommendation.benchmarkImpact.optimizationScoreChange}%`
        );
      }
    }

    // 📊 Get current health metrics
    console.log('\n📊 Current Schema Health Metrics:');
    const healthMetrics = await schemaGuardian.getCurrentHealthMetrics();
    if (healthMetrics) {
      console.log(`   Overall Health: ${healthMetrics.overallHealth}`);
      console.log(`   Normalization: ${healthMetrics.normalizationHealth}%`);
      console.log(`   Compliance: ${healthMetrics.complianceHealth}%`);
      console.log(`   Performance: ${healthMetrics.performanceHealth}%`);
      console.log(`   Security: ${healthMetrics.securityHealth}%`);
      console.log(`   Trends:`, healthMetrics.trends);
    }

    // 🧠 Get pattern insights
    console.log('\n🧠 Pattern Insights:');
    const patternInsight = await schemaGuardian.getPatternInsights('2NF', 'users');
    if (patternInsight) {
      console.log(`   Pattern: ${patternInsight.patternName}`);
      console.log(`   Frequency: ${patternInsight.frequency}`);
      console.log(`   Confidence: ${(patternInsight.confidence * 100).toFixed(1)}%`);
      console.log(`   Recommendation: ${patternInsight.recommendedAction}`);
    }

    // 📁 Sample real data analysis
    console.log('\n📁 Real Data Sampling Analysis:');
    const dataSamples = await schemaGuardian.sampleTableData('users');
    console.log(`   Sampled ${dataSamples.length} columns from users table`);

    for (const sample of dataSamples.slice(0, 3)) {
      // Show first 3 samples
      console.log(`   Column: ${sample.columnName}`);
      console.log(`     - Data Type: ${sample.dataType}`);
      console.log(`     - Non-atomic values: ${sample.nonAtomicValues}`);
      console.log(`     - Transitive dependencies: ${sample.transitiveDependencies}`);
      console.log(`     - Distribution skew: ${sample.distributionSkew.toFixed(2)}`);
    }

    // 📈 Get benchmark history
    console.log('\n📈 Benchmark History (Last 30 days):');
    const benchmarkHistory = await schemaGuardian.getBenchmarkHistory(30);
    console.log(`   Historical benchmarks: ${benchmarkHistory.length}`);

    if (benchmarkHistory.length > 0) {
      const latest = benchmarkHistory[0];
      console.log(`   Latest scores:`);
      console.log(`     - Normalization: ${latest.normalizationScore}%`);
      console.log(`     - Compliance: ${latest.complianceScore}%`);
      console.log(`     - Optimization: ${latest.optimizationScore}%`);
      console.log(`     - Trend: ${latest.trend}`);
    }

    // 🎯 Demonstrate approval workflow
    console.log('\n🎯 Approval Workflow Example:');
    if (recommendations.length > 0) {
      const firstRecommendation = recommendations[0];

      console.log('Developer reviews recommendation...');
      console.log(`   Recommendation: ${firstRecommendation.description}`);
      console.log(`   SQL Preview: ${firstRecommendation.sqlStatement?.statement}`);

      // Simulate developer approval
      const approved = Math.random() > 0.3; // 70% approval rate
      console.log(`   Developer decision: ${approved ? 'APPROVED' : 'REJECTED'}`);

      if (approved) {
        console.log('   Executing SQL statement...');
        console.log('   Running validation tests...');
        console.log('   ✅ Schema change applied successfully');

        // Record feedback for learning
        await schemaGuardian.recordFeedback({
          violationType: firstRecommendation.type,
          recommendationAccepted: true,
          table: firstRecommendation.table_name,
          column: firstRecommendation.column_name,
          confidence: firstRecommendation.confidence,
          developerFeedback: 'Applied successfully - improved data structure',
          implementationResult: 'success',
        });

        console.log('   📚 Learning feedback recorded');
      } else {
        console.log('   ❌ Schema change rejected');

        // Record feedback for learning
        await schemaGuardian.recordFeedback({
          violationType: firstRecommendation.type,
          recommendationAccepted: false,
          table: firstRecommendation.table_name,
          column: firstRecommendation.column_name,
          confidence: firstRecommendation.confidence,
          developerFeedback: 'Not needed for our current use case',
          implementationResult: 'failure',
        });

        console.log('   📚 Learning feedback recorded');
      }
    }

    console.log('\n🎉 SchemaGuardian 2.0 demonstration completed successfully!');
    console.log('\n📋 Key Features Demonstrated:');
    console.log('   ✅ Learning Loop with feedback recording');
    console.log('   ✅ Real data sampling and analysis');
    console.log('   ✅ SQL generation with rollback plans');
    console.log('   ✅ Automated test case generation');
    console.log('   ✅ Schema health benchmarking');
    console.log('   ✅ Pattern recognition and insights');
    console.log('   ✅ Confidence score adjustments');
    console.log('   ✅ Comprehensive audit logging');
  } catch (error) {
    console.error('❌ Error in SchemaGuardian 2.0 demonstration:', error);
  }
}

// 🚀 Run the demonstration
if (require.main === module) {
  demonstrateSchemaGuardian2().catch(console.error);
}

export { demonstrateSchemaGuardian2 };
