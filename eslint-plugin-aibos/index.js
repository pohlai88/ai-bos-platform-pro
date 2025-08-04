/**
 * 🛡️ AI-BOS ESLint Plugin
 *
 * Comprehensive automated enforcement of AI-BOS type safety rules
 * Prevents violations at development time and CI/CD
 */

module.exports = {
  rules: {
    // NextRequest Import Rules
    'no-nextrequest-from-middleware': {
      create(context) {
        return {
          ImportDeclaration(node) {
            if (
              node.source.value.includes('middleware') &&
              node.specifiers.some((spec) => spec.imported?.name === 'NextRequest')
            ) {
              context.report({
                node,
                message:
                  '❌ NEVER import NextRequest from middleware files. Import only from "next/server"',
                fix: (fixer) => {
                  return fixer.replaceText(node.source, '"next/server"');
                },
              });
            }
          },
          ExportNamedDeclaration(node) {
            if (node.specifiers?.some((spec) => spec.exported.name === 'NextRequest')) {
              context.report({
                node,
                message: '❌ NEVER export NextRequest from your modules',
              });
            }
          },
        };
      },
    },

    // TypeScript Anti-Patterns
    'no-any-usage': {
      create(context) {
        return {
          TSAnyKeyword(node) {
            context.report({
              node,
              message: '❌ NEVER use `any` type. Use `unknown` with proper validation',
              suggest: [
                {
                  desc: 'Replace with unknown and add validation',
                  fix: (fixer) => fixer.replaceText(node, 'unknown'),
                },
              ],
            });
          },
          TSAsExpression(node) {
            if (node.typeAnnotation.type === 'TSAnyKeyword') {
              context.report({
                node,
                message: '❌ NEVER use `as any`. Use proper type guards or schema validation',
              });
            }
          },
        };
      },
    },

    // API Route Rules
    'enforce-explicit-return-types': {
      create(context) {
        return {
          FunctionDeclaration(node) {
            if (node.async && !node.returnType) {
              const filename = context.getFilename();
              if (filename.includes('/api/') || filename.includes('route.ts')) {
                context.report({
                  node,
                  message: '❌ ALWAYS define explicit return types for API routes',
                });
              }
            }
          },
          VariableDeclarator(node) {
            if (
              node.init?.type === 'ArrowFunctionExpression' &&
              node.init.async &&
              !node.init.returnType
            ) {
              const filename = context.getFilename();
              if (filename.includes('/api/') || filename.includes('route.ts')) {
                context.report({
                  node,
                  message: '❌ ALWAYS define explicit return types for API routes',
                });
              }
            }
          },
        };
      },
    },

    // Error Handling Rules
    'enforce-httperror': {
      create(context) {
        return {
          ThrowStatement(node) {
            if (node.argument.type === 'NewExpression' && node.argument.callee.name === 'Error') {
              context.report({
                node,
                message: '❌ NEVER throw raw Error objects. Use HttpError with status codes',
                suggest: [
                  {
                    desc: 'Replace with HttpError',
                    fix: (fixer) => {
                      const args = node.argument.arguments;
                      const message = args[0]?.value || 'Unknown error';
                      return fixer.replaceText(
                        node.argument,
                        `new HttpError(500, ${JSON.stringify(message)})`
                      );
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Data Validation Rules
    'enforce-schema-validation': {
      create(context) {
        return {
          VariableDeclarator(node) {
            if (
              node.init?.type === 'AwaitExpression' &&
              node.init.argument.type === 'CallExpression' &&
              node.init.argument.callee.property?.name === 'json'
            ) {
              const hasTypeAnnotation = node.id.typeAnnotation;
              if (
                hasTypeAnnotation &&
                hasTypeAnnotation.typeAnnotation.type !== 'TSUnknownKeyword'
              ) {
                context.report({
                  node,
                  message:
                    '❌ NEVER directly assign JSON to typed variables. Use schema validation',
                  suggest: [
                    {
                      desc: 'Use schema validation',
                      fix: (fixer) => {
                        const varName = node.id.name;
                        const typeName =
                          hasTypeAnnotation.typeAnnotation.typeName?.name || 'Unknown';
                        return fixer.replaceText(
                          node,
                          `const ${varName} = ${typeName}Schema.parse(await ${node.init.argument.callee.object.name}.json())`
                        );
                      },
                    },
                  ],
                });
              }
            }
          },
        };
      },
    },

    // Export Control Rules
    'no-framework-type-exports': {
      create(context) {
        return {
          ExportNamedDeclaration(node) {
            const forbiddenTypes = ['NextRequest', 'NextResponse'];
            node.specifiers?.forEach((spec) => {
              if (forbiddenTypes.includes(spec.exported.name)) {
                context.report({
                  node,
                  message: `❌ NEVER export framework types like ${spec.exported.name} from your modules`,
                });
              }
            });
          },
        };
      },
    },

    // Branded Types Enforcement
    'enforce-branded-types': {
      create(context) {
        return {
          FunctionDeclaration(node) {
            if (node.async && node.params.length > 0) {
              const param = node.params[0];
              if (param.typeAnnotation?.typeAnnotation.typeName?.name === 'NextRequest') {
                const filename = context.getFilename();
                if (filename.includes('/api/') || filename.includes('route.ts')) {
                  context.report({
                    node,
                    message:
                      '❌ Use branded types (NextRequestFromServer) instead of raw NextRequest',
                  });
                }
              }
            }
          },
        };
      },
    },

    // Environment Variable Rules
    'enforce-env-validation': {
      create(context) {
        return {
          MemberExpression(node) {
            if (
              node.object.name === 'process' &&
              node.property.name === 'env' &&
              node.parent.type === 'MemberExpression'
            ) {
              context.report({
                node,
                message: '❌ NEVER use process.env directly. Use validated environment variables',
                suggest: [
                  {
                    desc: 'Use validated env object',
                    fix: (fixer) => {
                      const propName = node.parent.property.name;
                      return fixer.replaceText(node.parent, `env.${propName}`);
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Database Interaction Rules
    'enforce-type-safe-db': {
      create(context) {
        return {
          CallExpression(node) {
            if (
              node.callee.type === 'MemberExpression' &&
              node.callee.object.name === 'db' &&
              ['query', 'execute', 'raw'].includes(node.callee.property.name)
            ) {
              context.report({
                node,
                message: '❌ NEVER use raw database queries. Use type-safe query builders',
                suggest: [
                  {
                    desc: 'Use type-safe database operations',
                    fix: (fixer) => {
                      return fixer.replaceText(node.callee, 'db.user.findUnique');
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Client-Server Contract Rules
    'enforce-shared-schemas': {
      create(context) {
        return {
          TypeAliasDeclaration(node) {
            const filename = context.getFilename();
            if (filename.includes('/api/') || filename.includes('/shared/')) {
              context.report({
                node,
                message: '❌ NEVER define types manually. Use shared Zod schemas',
                suggest: [
                  {
                    desc: 'Use z.infer<typeof Schema>',
                    fix: (fixer) => {
                      return fixer.replaceText(
                        node,
                        `import { Schema } from '../shared/schemas';\ntype ${node.id.name} = z.infer<typeof Schema>;`
                      );
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Testing Rules
    'enforce-type-safe-tests': {
      create(context) {
        return {
          CallExpression(node) {
            if (
              node.callee.name === 'expect' &&
              node.arguments.some((arg) => arg.type === 'TSAsExpression')
            ) {
              context.report({
                node,
                message: '❌ NEVER use `as` in tests. Use schema validation',
                suggest: [
                  {
                    desc: 'Use schema validation',
                    fix: (fixer) => {
                      return fixer.replaceText(node.arguments[0], 'Schema.parse(user)');
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Utility Type Rules
    'enforce-satisfies-operator': {
      create(context) {
        return {
          TSAsExpression(node) {
            if (
              node.parent.type === 'VariableDeclarator' ||
              node.parent.type === 'AssignmentExpression'
            ) {
              context.report({
                node,
                message: '❌ Prefer `satisfies` over `as` for type assertions',
                suggest: [
                  {
                    desc: 'Use satisfies operator',
                    fix: (fixer) => {
                      const typeName = node.typeAnnotation.typeName?.name || 'unknown';
                      return fixer.replaceText(node, `satisfies ${typeName}`);
                    },
                  },
                ],
              });
            }
          },
        };
      },
    },

    // Branded Types for Critical Values
    'enforce-branded-critical-values': {
      create(context) {
        return {
          FunctionDeclaration(node) {
            node.params.forEach((param) => {
              if (param.typeAnnotation?.typeAnnotation.typeName?.name === 'string') {
                const paramName = param.name;
                if (['id', 'email', 'token', 'password'].includes(paramName)) {
                  context.report({
                    node,
                    message: `❌ Use branded types for ${paramName}. Define ${paramName.charAt(0).toUpperCase() + paramName.slice(1)}Id or ${paramName.charAt(0).toUpperCase() + paramName.slice(1)}Email`,
                    suggest: [
                      {
                        desc: 'Use branded type',
                        fix: (fixer) => {
                          const brandedType =
                            paramName.charAt(0).toUpperCase() + paramName.slice(1);
                          return fixer.replaceText(param.typeAnnotation, `: ${brandedType}`);
                        },
                      },
                    ],
                  });
                }
              }
            });
          },
        };
      },
    },
  },

  configs: {
    recommended: {
      plugins: ['aibos'],
      rules: {
        'aibos/no-nextrequest-from-middleware': 'error',
        'aibos/no-any-usage': 'error',
        'aibos/enforce-explicit-return-types': 'error',
        'aibos/enforce-httperror': 'error',
        'aibos/enforce-schema-validation': 'error',
        'aibos/no-framework-type-exports': 'error',
        'aibos/enforce-branded-types': 'error',
        'aibos/enforce-env-validation': 'error',
        'aibos/enforce-type-safe-db': 'error',
        'aibos/enforce-shared-schemas': 'error',
        'aibos/enforce-type-safe-tests': 'error',
        'aibos/enforce-satisfies-operator': 'error',
        'aibos/enforce-branded-critical-values': 'error',
      },
    },
    strict: {
      plugins: ['aibos'],
      rules: {
        'aibos/no-nextrequest-from-middleware': 'error',
        'aibos/no-any-usage': 'error',
        'aibos/enforce-explicit-return-types': 'error',
        'aibos/enforce-httperror': 'error',
        'aibos/enforce-schema-validation': 'error',
        'aibos/no-framework-type-exports': 'error',
        'aibos/enforce-branded-types': 'error',
        'aibos/enforce-env-validation': 'error',
        'aibos/enforce-type-safe-db': 'error',
        'aibos/enforce-shared-schemas': 'error',
        'aibos/enforce-type-safe-tests': 'error',
        'aibos/enforce-satisfies-operator': 'error',
        'aibos/enforce-branded-critical-values': 'error',
      },
    },
  },
};
