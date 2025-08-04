# Rainbond Implementation Plan for AI-BOS

## Overview

This document provides a practical implementation plan for incorporating
Rainbond's architectural patterns into our AI-BOS SaaS platform, adapted for our
TypeScript/Next.js technology stack.

## Phase 1: Core Architecture Implementation

### 1.1 Multi-Tenant Data Model

#### Database Schema (Supabase/PostgreSQL)

```sql
-- Core tenant table
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(40) UNIQUE NOT NULL,
    uuid VARCHAR(33) UNIQUE NOT NULL,
    eid VARCHAR(255),
    limit_cpu INTEGER DEFAULT 0,
    limit_storage INTEGER DEFAULT 0,
    limit_memory INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'normal',
    namespace VARCHAR(32) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tenant services table
CREATE TABLE tenant_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    service_id VARCHAR(32) UNIQUE NOT NULL,
    service_key VARCHAR(32),
    service_alias VARCHAR(30) NOT NULL,
    service_name VARCHAR(100),
    service_type VARCHAR(32),
    comment TEXT,
    container_cpu INTEGER DEFAULT 0,
    container_memory INTEGER DEFAULT 0,
    container_gpu INTEGER DEFAULT 0,
    upgrade_method VARCHAR(20) DEFAULT 'Rolling',
    extend_method VARCHAR(32) DEFAULT 'stateless',
    replicas INTEGER DEFAULT 1,
    deploy_version VARCHAR(255),
    category VARCHAR(50),
    cur_status VARCHAR(20) DEFAULT 'undeploy',
    status INTEGER DEFAULT 0,
    event_id VARCHAR(255),
    namespace VARCHAR(255),
    service_origin VARCHAR(20) DEFAULT 'assistant',
    kind VARCHAR(20) DEFAULT 'internal',
    app_id VARCHAR(255),
    k8s_component_name VARCHAR(255),
    job_strategy TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service environment variables
CREATE TABLE tenant_service_env_vars (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    service_id VARCHAR(32) NOT NULL,
    container_port INTEGER,
    name VARCHAR(1024),
    attr_name VARCHAR(1024) NOT NULL,
    attr_value TEXT NOT NULL,
    is_change BOOLEAN DEFAULT FALSE,
    scope VARCHAR(10) DEFAULT 'outer',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service ports
CREATE TABLE tenant_service_ports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    service_id VARCHAR(32) NOT NULL,
    container_port INTEGER NOT NULL,
    mapping_port INTEGER NOT NULL,
    protocol VARCHAR(10) NOT NULL,
    port_alias VARCHAR(255) NOT NULL,
    is_inner_service BOOLEAN,
    is_outer_service BOOLEAN,
    k8s_service_name VARCHAR(255),
    name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service volumes
CREATE TABLE tenant_service_volumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id VARCHAR(32) NOT NULL,
    category VARCHAR(50),
    volume_type VARCHAR(64),
    volume_name VARCHAR(40),
    host_path TEXT,
    volume_path VARCHAR(255),
    is_read_only BOOLEAN DEFAULT FALSE,
    volume_capacity BIGINT,
    access_mode VARCHAR(20),
    share_policy VARCHAR(50),
    backup_policy VARCHAR(50),
    reclaim_policy VARCHAR(50),
    allow_expansion BOOLEAN DEFAULT FALSE,
    volume_provider_name VARCHAR(255),
    mode INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service probes (health checks)
CREATE TABLE tenant_service_probes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id VARCHAR(32) NOT NULL,
    probe_id VARCHAR(32) NOT NULL,
    mode VARCHAR(20) DEFAULT 'liveness',
    scheme VARCHAR(10) DEFAULT 'http',
    path VARCHAR(255),
    port INTEGER DEFAULT 80,
    cmd TEXT,
    http_header VARCHAR(300),
    initial_delay_second INTEGER DEFAULT 4,
    period_second INTEGER DEFAULT 3,
    timeout_second INTEGER DEFAULT 5,
    is_used INTEGER DEFAULT 1,
    failure_threshold INTEGER DEFAULT 3,
    success_threshold INTEGER DEFAULT 1,
    failure_action VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### TypeScript Models (Drizzle ORM)

```typescript
// packages/shared-infrastructure/src/schemas/tenant.ts
import {
  pgTable,
  uuid,
  varchar,
  integer,
  text,
  boolean,
  timestamp,
  bigint,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 40 }).unique().notNull(),
  uuid: varchar('uuid', { length: 33 }).unique().notNull(),
  eid: varchar('eid', { length: 255 }),
  limitCpu: integer('limit_cpu').default(0),
  limitStorage: integer('limit_storage').default(0),
  limitMemory: integer('limit_memory').default(0),
  status: varchar('status', { length: 20 }).default('normal'),
  namespace: varchar('namespace', { length: 32 }).unique().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const tenantServices = pgTable('tenant_services', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, {
    onDelete: 'cascade',
  }),
  serviceId: varchar('service_id', { length: 32 }).unique().notNull(),
  serviceKey: varchar('service_key', { length: 32 }),
  serviceAlias: varchar('service_alias', { length: 30 }).notNull(),
  serviceName: varchar('service_name', { length: 100 }),
  serviceType: varchar('service_type', { length: 32 }),
  comment: text('comment'),
  containerCpu: integer('container_cpu').default(0),
  containerMemory: integer('container_memory').default(0),
  containerGpu: integer('container_gpu').default(0),
  upgradeMethod: varchar('upgrade_method', { length: 20 }).default('Rolling'),
  extendMethod: varchar('extend_method', { length: 32 }).default('stateless'),
  replicas: integer('replicas').default(1),
  deployVersion: varchar('deploy_version', { length: 255 }),
  category: varchar('category', { length: 50 }),
  curStatus: varchar('cur_status', { length: 20 }).default('undeploy'),
  status: integer('status').default(0),
  eventId: varchar('event_id', { length: 255 }),
  namespace: varchar('namespace', { length: 255 }),
  serviceOrigin: varchar('service_origin', { length: 20 }).default('assistant'),
  kind: varchar('kind', { length: 20 }).default('internal'),
  appId: varchar('app_id', { length: 255 }),
  k8sComponentName: varchar('k8s_component_name', { length: 255 }),
  jobStrategy: text('job_strategy'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const tenantServiceEnvVars = pgTable('tenant_service_env_vars', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, {
    onDelete: 'cascade',
  }),
  serviceId: varchar('service_id', { length: 32 }).notNull(),
  containerPort: integer('container_port'),
  name: varchar('name', { length: 1024 }),
  attrName: varchar('attr_name', { length: 1024 }).notNull(),
  attrValue: text('attr_value').notNull(),
  isChange: boolean('is_change').default(false),
  scope: varchar('scope', { length: 10 }).default('outer'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tenantServicePorts = pgTable('tenant_service_ports', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, {
    onDelete: 'cascade',
  }),
  serviceId: varchar('service_id', { length: 32 }).notNull(),
  containerPort: integer('container_port').notNull(),
  mappingPort: integer('mapping_port').notNull(),
  protocol: varchar('protocol', { length: 10 }).notNull(),
  portAlias: varchar('port_alias', { length: 255 }).notNull(),
  isInnerService: boolean('is_inner_service'),
  isOuterService: boolean('is_outer_service'),
  k8sServiceName: varchar('k8s_service_name', { length: 255 }),
  name: varchar('name', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tenantServiceVolumes = pgTable('tenant_service_volumes', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceId: varchar('service_id', { length: 32 }).notNull(),
  category: varchar('category', { length: 50 }),
  volumeType: varchar('volume_type', { length: 64 }),
  volumeName: varchar('volume_name', { length: 40 }),
  hostPath: text('host_path'),
  volumePath: varchar('volume_path', { length: 255 }),
  isReadOnly: boolean('is_read_only').default(false),
  volumeCapacity: bigint('volume_capacity', { mode: 'number' }),
  accessMode: varchar('access_mode', { length: 20 }),
  sharePolicy: varchar('share_policy', { length: 50 }),
  backupPolicy: varchar('backup_policy', { length: 50 }),
  reclaimPolicy: varchar('reclaim_policy', { length: 50 }),
  allowExpansion: boolean('allow_expansion').default(false),
  volumeProviderName: varchar('volume_provider_name', { length: 255 }),
  mode: integer('mode'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tenantServiceProbes = pgTable('tenant_service_probes', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceId: varchar('service_id', { length: 32 }).notNull(),
  probeId: varchar('probe_id', { length: 32 }).notNull(),
  mode: varchar('mode', { length: 20 }).default('liveness'),
  scheme: varchar('scheme', { length: 10 }).default('http'),
  path: varchar('path', { length: 255 }),
  port: integer('port').default(80),
  cmd: text('cmd'),
  httpHeader: varchar('http_header', { length: 300 }),
  initialDelaySecond: integer('initial_delay_second').default(4),
  periodSecond: integer('period_second').default(3),
  timeoutSecond: integer('timeout_second').default(5),
  isUsed: integer('is_used').default(1),
  failureThreshold: integer('failure_threshold').default(3),
  successThreshold: integer('success_threshold').default(1),
  failureAction: varchar('failure_action', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
});

// Zod schemas for validation
export const insertTenantSchema = createInsertSchema(tenants);
export const selectTenantSchema = createSelectSchema(tenants);
export const insertTenantServiceSchema = createInsertSchema(tenantServices);
export const selectTenantServiceSchema = createSelectSchema(tenantServices);

// Type exports
export type Tenant = z.infer<typeof selectTenantSchema>;
export type TenantService = z.infer<typeof selectTenantServiceSchema>;
export type NewTenant = z.infer<typeof insertTenantSchema>;
export type NewTenantService = z.infer<typeof insertTenantServiceSchema>;
```

### 1.2 API Interface Design

#### Service Interfaces

```typescript
// packages/shared-infrastructure/src/types/api-interfaces.ts
import { NextRequest } from 'next/server';
import {
  Tenant,
  TenantService,
  NewTenant,
  NewTenantService,
} from '../schemas/tenant';

export interface TenantInterface {
  // Tenant management
  getTenant(tenantId: string): Promise<Tenant | null>;
  listTenants(): Promise<Tenant[]>;
  createTenant(tenant: NewTenant): Promise<Tenant>;
  updateTenant(tenantId: string, updates: Partial<Tenant>): Promise<Tenant>;
  deleteTenant(tenantId: string): Promise<void>;

  // Tenant resources
  getTenantResources(tenantId: string): Promise<TenantResourceInfo>;
  getTenantServices(tenantId: string): Promise<TenantService[]>;

  // Service management within tenant
  getService(
    tenantId: string,
    serviceId: string
  ): Promise<TenantService | null>;
  createService(
    tenantId: string,
    service: NewTenantService
  ): Promise<TenantService>;
  updateService(
    tenantId: string,
    serviceId: string,
    updates: Partial<TenantService>
  ): Promise<TenantService>;
  deleteService(tenantId: string, serviceId: string): Promise<void>;

  // Service lifecycle
  startService(tenantId: string, serviceId: string): Promise<void>;
  stopService(tenantId: string, serviceId: string): Promise<void>;
  restartService(tenantId: string, serviceId: string): Promise<void>;
  buildService(
    tenantId: string,
    serviceId: string,
    buildConfig: BuildConfig
  ): Promise<void>;
  deployService(tenantId: string, serviceId: string): Promise<void>;
}

export interface ServiceInterface {
  // Service configuration
  getServiceConfig(tenantId: string, serviceId: string): Promise<ServiceConfig>;
  updateServiceConfig(
    tenantId: string,
    serviceId: string,
    config: Partial<ServiceConfig>
  ): Promise<ServiceConfig>;

  // Environment variables
  getServiceEnvVars(
    tenantId: string,
    serviceId: string
  ): Promise<ServiceEnvVar[]>;
  setServiceEnvVar(
    tenantId: string,
    serviceId: string,
    envVar: ServiceEnvVar
  ): Promise<void>;
  deleteServiceEnvVar(
    tenantId: string,
    serviceId: string,
    envVarId: string
  ): Promise<void>;

  // Ports
  getServicePorts(tenantId: string, serviceId: string): Promise<ServicePort[]>;
  addServicePort(
    tenantId: string,
    serviceId: string,
    port: ServicePort
  ): Promise<void>;
  removeServicePort(
    tenantId: string,
    serviceId: string,
    portId: string
  ): Promise<void>;

  // Volumes
  getServiceVolumes(
    tenantId: string,
    serviceId: string
  ): Promise<ServiceVolume[]>;
  addServiceVolume(
    tenantId: string,
    serviceId: string,
    volume: ServiceVolume
  ): Promise<void>;
  removeServiceVolume(
    tenantId: string,
    serviceId: string,
    volumeId: string
  ): Promise<void>;

  // Health checks
  getServiceProbes(
    tenantId: string,
    serviceId: string
  ): Promise<ServiceProbe[]>;
  addServiceProbe(
    tenantId: string,
    serviceId: string,
    probe: ServiceProbe
  ): Promise<void>;
  removeServiceProbe(
    tenantId: string,
    serviceId: string,
    probeId: string
  ): Promise<void>;
}

export interface ApplicationInterface {
  // Application management
  getApplication(appId: string): Promise<Application | null>;
  listApplications(tenantId: string): Promise<Application[]>;
  createApplication(
    tenantId: string,
    app: NewApplication
  ): Promise<Application>;
  updateApplication(
    appId: string,
    updates: Partial<Application>
  ): Promise<Application>;
  deleteApplication(appId: string): Promise<void>;

  // Application components
  getApplicationComponents(appId: string): Promise<TenantService[]>;
  addComponentToApp(appId: string, serviceId: string): Promise<void>;
  removeComponentFromApp(appId: string, serviceId: string): Promise<void>;

  // Application deployment
  deployApplication(appId: string): Promise<void>;
  undeployApplication(appId: string): Promise<void>;
  getApplicationStatus(appId: string): Promise<ApplicationStatus>;
}

// Supporting types
export interface TenantResourceInfo {
  cpu: number;
  memory: number;
  storage: number;
  usedCpu: number;
  usedMemory: number;
  usedStorage: number;
}

export interface ServiceConfig {
  containerCpu: number;
  containerMemory: number;
  containerGpu: number;
  replicas: number;
  upgradeMethod: string;
  extendMethod: string;
}

export interface ServiceEnvVar {
  name: string;
  value: string;
  scope: 'outer' | 'inner' | 'both';
  isChange: boolean;
}

export interface ServicePort {
  containerPort: number;
  mappingPort: number;
  protocol: 'http' | 'https' | 'tcp' | 'grpc' | 'udp' | 'mysql';
  portAlias: string;
  isInnerService: boolean;
  isOuterService: boolean;
}

export interface ServiceVolume {
  category: string;
  volumeType: string;
  volumeName: string;
  hostPath?: string;
  volumePath: string;
  isReadOnly: boolean;
  volumeCapacity?: number;
  accessMode?: string;
  sharePolicy?: string;
  backupPolicy?: string;
  reclaimPolicy?: string;
  allowExpansion: boolean;
  volumeProviderName?: string;
}

export interface ServiceProbe {
  mode: 'liveness' | 'readiness' | 'startup';
  scheme: 'http' | 'https' | 'tcp';
  path?: string;
  port: number;
  cmd?: string;
  httpHeader?: string;
  initialDelaySecond: number;
  periodSecond: number;
  timeoutSecond: number;
  isUsed: boolean;
  failureThreshold: number;
  successThreshold: number;
  failureAction?: string;
}

export interface BuildConfig {
  kind: 'image' | 'code' | 'slug';
  imageUrl?: string;
  repoUrl?: string;
  branch?: string;
  lang?: string;
  serverType?: string;
  user?: string;
  password?: string;
  cmd?: string;
  envs?: Record<string, string>;
}

export interface Application {
  id: string;
  tenantId: string;
  name: string;
  appType: 'rainbond' | 'helm';
  version: string;
  k8sApp: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewApplication {
  tenantId: string;
  name: string;
  appType: 'rainbond' | 'helm';
  version: string;
  k8sApp: string;
}

export interface ApplicationStatus {
  status: string;
  message?: string;
  components: ComponentStatus[];
}

export interface ComponentStatus {
  serviceId: string;
  status: string;
  replicas: number;
  readyReplicas: number;
  pods: PodStatus[];
}

export interface PodStatus {
  name: string;
  phase: string;
  podIp?: string;
  nodeName?: string;
  restartCount: number;
  ready: boolean;
}
```

### 1.3 API Route Implementation

#### Next.js API Routes

```typescript
// apps/backend/src/app/api/v1/tenants/route.ts
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/database';
import { tenants, insertTenantSchema } from '@/schemas/tenant';
import { HttpError } from '@/lib/errors';
import { validateRequest } from '@/lib/validation';

const createTenantSchema = z.object({
  name: z.string().min(1).max(40),
  eid: z.string().optional(),
  limitCpu: z.number().int().min(0).default(0),
  limitStorage: z.number().int().min(0).default(0),
  limitMemory: z.number().int().min(0).default(0),
});

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const [tenantList, total] = await Promise.all([
      db.select().from(tenants).limit(limit).offset(offset),
      db.select({ count: sql`count(*)` }).from(tenants),
    ]);

    return Response.json({
      data: tenantList,
      pagination: {
        page,
        limit,
        total: total[0].count,
        pages: Math.ceil(total[0].count / limit),
      },
    });
  } catch (error) {
    throw new HttpError(500, 'Failed to fetch tenants');
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await validateRequest(req, createTenantSchema);

    // Generate unique UUID and namespace
    const uuid = crypto.randomUUID();
    const namespace = `tenant-${body.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`;

    const newTenant = {
      ...body,
      uuid,
      namespace,
      status: 'normal',
    };

    const [tenant] = await db.insert(tenants).values(newTenant).returning();

    return Response.json({ data: tenant }, { status: 201 });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(500, 'Failed to create tenant');
  }
}
```

```typescript
// apps/backend/src/app/api/v1/tenants/[tenantId]/services/route.ts
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/database';
import { tenantServices, insertTenantServiceSchema } from '@/schemas/tenant';
import { HttpError } from '@/lib/errors';
import { validateRequest } from '@/lib/validation';

const createServiceSchema = z.object({
  serviceAlias: z.string().min(1).max(30),
  serviceType: z.string().optional(),
  comment: z.string().optional(),
  containerCpu: z.number().int().min(0).default(0),
  containerMemory: z.number().int().min(0).default(0),
  containerGpu: z.number().int().min(0).default(0),
  extendMethod: z.string().default('stateless'),
  replicas: z.number().int().min(1).default(1),
  category: z.string().optional(),
  appId: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    const { tenantId } = params;
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const [services, total] = await Promise.all([
      db
        .select()
        .from(tenantServices)
        .where(eq(tenantServices.tenantId, tenantId))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql`count(*)` })
        .from(tenantServices)
        .where(eq(tenantServices.tenantId, tenantId)),
    ]);

    return Response.json({
      data: services,
      pagination: {
        page,
        limit,
        total: total[0].count,
        pages: Math.ceil(total[0].count / limit),
      },
    });
  } catch (error) {
    throw new HttpError(500, 'Failed to fetch services');
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    const { tenantId } = params;
    const body = await validateRequest(req, createServiceSchema);

    // Generate unique service ID
    const serviceId = crypto.randomUUID();
    const serviceKey = crypto.randomUUID();

    const newService = {
      ...body,
      tenantId,
      serviceId,
      serviceKey,
      curStatus: 'undeploy',
      kind: 'internal',
      serviceOrigin: 'assistant',
    };

    const [service] = await db
      .insert(tenantServices)
      .values(newService)
      .returning();

    return Response.json({ data: service }, { status: 201 });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(500, 'Failed to create service');
  }
}
```

### 1.4 Service Lifecycle Management

#### Service State Machine

```typescript
// packages/shared-infrastructure/src/types/service-states.ts
export type ServiceStatus =
  | 'undeploy' // Service not deployed
  | 'deploying' // Service being deployed
  | 'running' // Service running normally
  | 'stopping' // Service being stopped
  | 'stopped' // Service stopped
  | 'starting' // Service being started
  | 'restarting' // Service being restarted
  | 'updating' // Service being updated
  | 'failed' // Service deployment failed
  | 'unhealthy' // Service running but unhealthy
  | 'scaling' // Service being scaled
  | 'building' // Service being built
  | 'deleting'; // Service being deleted

export interface ServiceStateTransition {
  from: ServiceStatus;
  to: ServiceStatus;
  action: string;
  allowed: boolean;
}

export const SERVICE_STATE_TRANSITIONS: ServiceStateTransition[] = [
  // Deploy transitions
  { from: 'undeploy', to: 'deploying', action: 'deploy', allowed: true },
  { from: 'deploying', to: 'running', action: 'deploy_success', allowed: true },
  { from: 'deploying', to: 'failed', action: 'deploy_failed', allowed: true },

  // Start/Stop transitions
  { from: 'stopped', to: 'starting', action: 'start', allowed: true },
  { from: 'starting', to: 'running', action: 'start_success', allowed: true },
  { from: 'starting', to: 'failed', action: 'start_failed', allowed: true },
  { from: 'running', to: 'stopping', action: 'stop', allowed: true },
  { from: 'stopping', to: 'stopped', action: 'stop_success', allowed: true },

  // Restart transitions
  { from: 'running', to: 'restarting', action: 'restart', allowed: true },
  {
    from: 'restarting',
    to: 'running',
    action: 'restart_success',
    allowed: true,
  },
  { from: 'restarting', to: 'failed', action: 'restart_failed', allowed: true },

  // Update transitions
  { from: 'running', to: 'updating', action: 'update', allowed: true },
  { from: 'updating', to: 'running', action: 'update_success', allowed: true },
  { from: 'updating', to: 'failed', action: 'update_failed', allowed: true },

  // Build transitions
  { from: 'undeploy', to: 'building', action: 'build', allowed: true },
  { from: 'building', to: 'undeploy', action: 'build_success', allowed: true },
  { from: 'building', to: 'failed', action: 'build_failed', allowed: true },

  // Scale transitions
  { from: 'running', to: 'scaling', action: 'scale', allowed: true },
  { from: 'scaling', to: 'running', action: 'scale_success', allowed: true },
  { from: 'scaling', to: 'failed', action: 'scale_failed', allowed: true },

  // Delete transitions
  { from: 'undeploy', to: 'deleting', action: 'delete', allowed: true },
  { from: 'stopped', to: 'deleting', action: 'delete', allowed: true },
  { from: 'failed', to: 'deleting', action: 'delete', allowed: true },
];

export class ServiceStateManager {
  private static isValidTransition(
    from: ServiceStatus,
    to: ServiceStatus
  ): boolean {
    return SERVICE_STATE_TRANSITIONS.some(
      (transition) =>
        transition.from === from && transition.to === to && transition.allowed
    );
  }

  static canTransition(from: ServiceStatus, to: ServiceStatus): boolean {
    return this.isValidTransition(from, to);
  }

  static getValidTransitions(from: ServiceStatus): ServiceStatus[] {
    return SERVICE_STATE_TRANSITIONS.filter(
      (transition) => transition.from === from && transition.allowed
    ).map((transition) => transition.to);
  }

  static validateTransition(from: ServiceStatus, to: ServiceStatus): void {
    if (!this.isValidTransition(from, to)) {
      throw new Error(`Invalid state transition from ${from} to ${to}`);
    }
  }
}
```

#### Service Lifecycle Service

```typescript
// packages/shared-infrastructure/src/services/service-lifecycle.ts
import { db } from '@/lib/database';
import { tenantServices } from '@/schemas/tenant';
import { ServiceStateManager, ServiceStatus } from '@/types/service-states';
import { HttpError } from '@/lib/errors';
import { eq } from 'drizzle-orm';

export class ServiceLifecycleService {
  static async updateServiceStatus(
    tenantId: string,
    serviceId: string,
    newStatus: ServiceStatus
  ): Promise<void> {
    const [service] = await db
      .select()
      .from(tenantServices)
      .where(eq(tenantServices.serviceId, serviceId))
      .limit(1);

    if (!service) {
      throw new HttpError(404, 'Service not found');
    }

    if (service.tenantId !== tenantId) {
      throw new HttpError(403, 'Access denied');
    }

    ServiceStateManager.validateTransition(
      service.curStatus as ServiceStatus,
      newStatus
    );

    await db
      .update(tenantServices)
      .set({ curStatus: newStatus, updatedAt: new Date() })
      .where(eq(tenantServices.serviceId, serviceId));
  }

  static async startService(
    tenantId: string,
    serviceId: string
  ): Promise<void> {
    await this.updateServiceStatus(tenantId, serviceId, 'starting');

    try {
      // TODO: Implement actual service start logic
      // This would involve Kubernetes API calls, Docker commands, etc.

      await this.updateServiceStatus(tenantId, serviceId, 'running');
    } catch (error) {
      await this.updateServiceStatus(tenantId, serviceId, 'failed');
      throw error;
    }
  }

  static async stopService(tenantId: string, serviceId: string): Promise<void> {
    await this.updateServiceStatus(tenantId, serviceId, 'stopping');

    try {
      // TODO: Implement actual service stop logic

      await this.updateServiceStatus(tenantId, serviceId, 'stopped');
    } catch (error) {
      await this.updateServiceStatus(tenantId, serviceId, 'failed');
      throw error;
    }
  }

  static async restartService(
    tenantId: string,
    serviceId: string
  ): Promise<void> {
    await this.updateServiceStatus(tenantId, serviceId, 'restarting');

    try {
      // TODO: Implement actual service restart logic

      await this.updateServiceStatus(tenantId, serviceId, 'running');
    } catch (error) {
      await this.updateServiceStatus(tenantId, serviceId, 'failed');
      throw error;
    }
  }

  static async deployService(
    tenantId: string,
    serviceId: string
  ): Promise<void> {
    await this.updateServiceStatus(tenantId, serviceId, 'deploying');

    try {
      // TODO: Implement actual service deployment logic

      await this.updateServiceStatus(tenantId, serviceId, 'running');
    } catch (error) {
      await this.updateServiceStatus(tenantId, serviceId, 'failed');
      throw error;
    }
  }

  static async buildService(
    tenantId: string,
    serviceId: string,
    buildConfig: BuildConfig
  ): Promise<void> {
    await this.updateServiceStatus(tenantId, serviceId, 'building');

    try {
      // TODO: Implement actual service build logic

      await this.updateServiceStatus(tenantId, serviceId, 'undeploy');
    } catch (error) {
      await this.updateServiceStatus(tenantId, serviceId, 'failed');
      throw error;
    }
  }
}
```

## Phase 2: Advanced Features

### 2.1 Health Check System

```typescript
// packages/shared-infrastructure/src/services/health-check.ts
import { db } from '@/lib/database';
import { tenantServiceProbes } from '@/schemas/tenant';
import { eq } from 'drizzle-orm';

export interface HealthCheckResult {
  serviceId: string;
  probeId: string;
  mode: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  lastCheck: Date;
  responseTime?: number;
  error?: string;
}

export class HealthCheckService {
  static async performHealthCheck(
    serviceId: string,
    probe: ServiceProbe
  ): Promise<HealthCheckResult> {
    const startTime = Date.now();
    let status: 'healthy' | 'unhealthy' | 'unknown' = 'unknown';
    let error: string | undefined;

    try {
      switch (probe.scheme) {
        case 'http':
        case 'https':
          status = await this.performHttpHealthCheck(probe);
          break;
        case 'tcp':
          status = await this.performTcpHealthCheck(probe);
          break;
        default:
          throw new Error(`Unsupported probe scheme: ${probe.scheme}`);
      }
    } catch (err) {
      status = 'unhealthy';
      error = err instanceof Error ? err.message : 'Unknown error';
    }

    const responseTime = Date.now() - startTime;

    return {
      serviceId,
      probeId: probe.probeId,
      mode: probe.mode,
      status,
      lastCheck: new Date(),
      responseTime,
      error,
    };
  }

  private static async performHttpHealthCheck(
    probe: ServiceProbe
  ): Promise<'healthy' | 'unhealthy'> {
    const url = `${probe.scheme}://localhost:${probe.port}${probe.path || '/'}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      probe.timeoutSecond * 1000
    );

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: probe.httpHeader ? this.parseHeaders(probe.httpHeader) : {},
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status >= 200 && response.status < 400) {
        return 'healthy';
      } else {
        return 'unhealthy';
      }
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  private static async performTcpHealthCheck(
    probe: ServiceProbe
  ): Promise<'healthy' | 'unhealthy'> {
    // TODO: Implement TCP health check
    // This would involve creating a TCP connection to the specified port
    throw new Error('TCP health check not implemented yet');
  }

  private static parseHeaders(headerString: string): Record<string, string> {
    const headers: Record<string, string> = {};
    const pairs = headerString.split(',');

    for (const pair of pairs) {
      const [key, value] = pair.split('=').map((s) => s.trim());
      if (key && value) {
        headers[key] = value;
      }
    }

    return headers;
  }

  static async getServiceHealthStatus(
    serviceId: string
  ): Promise<HealthCheckResult[]> {
    const probes = await db
      .select()
      .from(tenantServiceProbes)
      .where(eq(tenantServiceProbes.serviceId, serviceId));

    const healthChecks = await Promise.all(
      probes.map((probe) => this.performHealthCheck(serviceId, probe))
    );

    return healthChecks;
  }
}
```

### 2.2 Resource Management

```typescript
// packages/shared-infrastructure/src/services/resource-manager.ts
import { db } from '@/lib/database';
import { tenants, tenantServices } from '@/schemas/tenant';
import { eq } from 'drizzle-orm';

export interface ResourceUsage {
  cpu: number;
  memory: number;
  storage: number;
}

export interface ResourceQuota {
  cpu: number;
  memory: number;
  storage: number;
}

export class ResourceManager {
  static async getTenantResourceUsage(
    tenantId: string
  ): Promise<ResourceUsage> {
    const services = await db
      .select({
        containerCpu: tenantServices.containerCpu,
        containerMemory: tenantServices.containerMemory,
        replicas: tenantServices.replicas,
      })
      .from(tenantServices)
      .where(eq(tenantServices.tenantId, tenantId));

    const usage: ResourceUsage = {
      cpu: 0,
      memory: 0,
      storage: 0,
    };

    for (const service of services) {
      usage.cpu += service.containerCpu * service.replicas;
      usage.memory += service.containerMemory * service.replicas;
      // TODO: Add storage calculation based on volumes
    }

    return usage;
  }

  static async getTenantResourceQuota(
    tenantId: string
  ): Promise<ResourceQuota> {
    const [tenant] = await db
      .select({
        limitCpu: tenants.limitCpu,
        limitMemory: tenants.limitMemory,
        limitStorage: tenants.limitStorage,
      })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    return {
      cpu: tenant.limitCpu,
      memory: tenant.limitMemory,
      storage: tenant.limitStorage,
    };
  }

  static async checkResourceAvailability(
    tenantId: string,
    requiredResources: ResourceUsage
  ): Promise<boolean> {
    const [usage, quota] = await Promise.all([
      this.getTenantResourceUsage(tenantId),
      this.getTenantResourceQuota(tenantId),
    ]);

    const newUsage = {
      cpu: usage.cpu + requiredResources.cpu,
      memory: usage.memory + requiredResources.memory,
      storage: usage.storage + requiredResources.storage,
    };

    return (
      newUsage.cpu <= quota.cpu &&
      newUsage.memory <= quota.memory &&
      newUsage.storage <= quota.storage
    );
  }

  static async allocateResources(
    tenantId: string,
    serviceId: string,
    resources: ResourceUsage
  ): Promise<void> {
    const available = await this.checkResourceAvailability(tenantId, resources);

    if (!available) {
      throw new Error('Insufficient resources');
    }

    // TODO: Implement actual resource allocation
    // This would involve updating the service configuration
    // and potentially interacting with Kubernetes resource quotas
  }

  static async deallocateResources(
    tenantId: string,
    serviceId: string
  ): Promise<void> {
    // TODO: Implement resource deallocation
  }
}
```

## Implementation Timeline

### Week 1-2: Database Schema

- [ ] Create database migration scripts
- [ ] Implement Drizzle ORM models
- [ ] Set up database connections
- [ ] Create seed data for testing

### Week 3-4: Core API Implementation

- [ ] Implement tenant management APIs
- [ ] Implement service management APIs
- [ ] Add comprehensive validation
- [ ] Set up error handling

### Week 5-6: Service Lifecycle

- [ ] Implement service state machine
- [ ] Create service lifecycle service
- [ ] Add health check system
- [ ] Implement resource management

### Week 7-8: Testing & Documentation

- [ ] Write comprehensive tests
- [ ] Create API documentation
- [ ] Performance testing
- [ ] Security review

## Next Steps

1. **Review and approve the implementation plan**
2. **Set up development environment**
3. **Begin with database schema implementation**
4. **Create proof-of-concept API endpoints**
5. **Iterate and refine based on testing**

This implementation plan provides a solid foundation for incorporating
Rainbond's architectural patterns into our AI-BOS platform while maintaining our
existing TypeScript/Next.js technology stack.
