-- AI-BOS Windows Platform Database Schema
-- Multi-tenant architecture with manifest-driven app management
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tenants Table (Multi-tenant isolation)
CREATE TABLE IF NOT EXISTS tenants (
  tenant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  settings JSONB DEFAULT '{}'::jsonb,
  quota_limits JSONB DEFAULT '{}'::jsonb
);

-- 2. Users Table (Multi-tenant user management)
CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user', 'viewer')),
  permissions JSONB DEFAULT '[]'::jsonb,
  password_hash TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Manifests Table (App manifest storage)
CREATE TABLE IF NOT EXISTS manifests (
  manifest_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  manifest_name TEXT NOT NULL,
  description TEXT,
  manifest_json JSONB NOT NULL,
  version TEXT DEFAULT '1.0.0',
  api_version TEXT DEFAULT '2024.1.0',
  min_platform_version TEXT DEFAULT '2024.1.0',
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES users(user_id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Apps Table (Installed apps per tenant)
CREATE TABLE IF NOT EXISTS apps (
  app_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  manifest_id UUID NOT NULL REFERENCES manifests(manifest_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT DEFAULT 'installed' CHECK (status IN ('installed', 'running', 'stopped', 'error')),
  settings JSONB DEFAULT '{}'::jsonb,
  quota_usage JSONB DEFAULT '{}'::jsonb,
  installed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Entities Table (Data entities per app)
CREATE TABLE IF NOT EXISTS entities (
  entity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  manifest_id UUID REFERENCES manifests(manifest_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  schema_json JSONB NOT NULL,
  tags JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(tenant_id, name)
);

-- 6. Events Table (Event-driven architecture)
CREATE TABLE IF NOT EXISTS events (
  event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  app_id UUID REFERENCES apps(app_id) ON DELETE SET NULL,
  event_name TEXT NOT NULL,
  payload JSONB DEFAULT '{}'::jsonb,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Event Subscriptions Table (App event subscriptions)
CREATE TABLE IF NOT EXISTS event_subscriptions (
  subscription_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  app_id UUID NOT NULL REFERENCES apps(app_id) ON DELETE CASCADE,
  event_name TEXT NOT NULL,
  handler_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Audit Logs Table (Comprehensive audit trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  app_id UUID REFERENCES apps(app_id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Security Context Table (App security monitoring)
CREATE TABLE IF NOT EXISTS security_contexts (
  context_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  app_id UUID NOT NULL REFERENCES apps(app_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  permissions JSONB DEFAULT '{}'::jsonb,
  quota_limits JSONB DEFAULT '{}'::jsonb,
  current_usage JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. State Bus Table (Inter-app state management)
CREATE TABLE IF NOT EXISTS state_bus (
  state_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  app_id UUID REFERENCES apps(app_id) ON DELETE SET NULL,
  state_key TEXT NOT NULL,
  state_data JSONB NOT NULL,
  is_shared BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Performance Metrics Table (App performance monitoring)
CREATE TABLE IF NOT EXISTS performance_metrics (
  metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  app_id UUID NOT NULL REFERENCES apps(app_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_unit TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Error Logs Table (App error tracking)
CREATE TABLE IF NOT EXISTS error_logs (
  error_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  app_id UUID REFERENCES apps(app_id) ON DELETE SET NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  error_type TEXT NOT NULL,
  error_message TEXT NOT NULL,
  stack_trace TEXT,
  context JSONB DEFAULT '{}'::jsonb,
  severity TEXT DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_apps_tenant_id ON apps(tenant_id);
CREATE INDEX IF NOT EXISTS idx_apps_manifest_id ON apps(manifest_id);
CREATE INDEX IF NOT EXISTS idx_entities_tenant_id ON entities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_entities_manifest_id ON entities(manifest_id);
CREATE INDEX IF NOT EXISTS idx_events_tenant_id ON events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_events_app_id ON events(app_id);
CREATE INDEX IF NOT EXISTS idx_events_event_name ON events(event_name);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_event_subscriptions_tenant_id ON event_subscriptions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_event_subscriptions_app_id ON event_subscriptions(app_id);
CREATE INDEX IF NOT EXISTS idx_event_subscriptions_event_name ON event_subscriptions(event_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_security_contexts_app_id ON security_contexts(app_id);
CREATE INDEX IF NOT EXISTS idx_security_contexts_tenant_id ON security_contexts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_state_bus_tenant_id ON state_bus(tenant_id);
CREATE INDEX IF NOT EXISTS idx_state_bus_app_id ON state_bus(app_id);
CREATE INDEX IF NOT EXISTS idx_state_bus_state_key ON state_bus(state_key);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_app_id ON performance_metrics(app_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_timestamp ON performance_metrics(timestamp);
CREATE INDEX IF NOT EXISTS idx_error_logs_app_id ON error_logs(app_id);
CREATE INDEX IF NOT EXISTS idx_error_logs_severity ON error_logs(severity);
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON error_logs(created_at);

-- Row Level Security (RLS) Policies
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE state_bus ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Multi-tenant Isolation
CREATE POLICY "Tenants isolation" ON tenants
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Users isolation" ON users
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Apps isolation" ON apps
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Entities isolation" ON entities
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Events isolation" ON events
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Event subscriptions isolation" ON event_subscriptions
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Audit logs isolation" ON audit_logs
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Security contexts isolation" ON security_contexts
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "State bus isolation" ON state_bus
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Performance metrics isolation" ON performance_metrics
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY "Error logs isolation" ON error_logs
  FOR ALL USING (tenant_id = current_setting('app.tenant_id')::UUID);

-- Functions for Automatic Timestamp Updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for Automatic Timestamp Updates
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_manifests_updated_at BEFORE UPDATE ON manifests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_apps_updated_at BEFORE UPDATE ON apps
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_event_subscriptions_updated_at BEFORE UPDATE ON event_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_contexts_updated_at BEFORE UPDATE ON security_contexts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_state_bus_updated_at BEFORE UPDATE ON state_bus
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Functions for Security Context Management
CREATE OR REPLACE FUNCTION create_security_context(
  p_app_id UUID,
  p_tenant_id UUID,
  p_permissions JSONB DEFAULT '{}'::jsonb,
  p_quota_limits JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  v_context_id UUID;
BEGIN
  INSERT INTO security_contexts (app_id, tenant_id, permissions, quota_limits)
  VALUES (p_app_id, p_tenant_id, p_permissions, p_quota_limits)
  RETURNING context_id INTO v_context_id;

  RETURN v_context_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Functions for State Bus Management
CREATE OR REPLACE FUNCTION set_shared_state(
  p_tenant_id UUID,
  p_state_key TEXT,
  p_state_data JSONB,
  p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_state_id UUID;
BEGIN
  INSERT INTO state_bus (tenant_id, state_key, state_data, is_shared, expires_at)
  VALUES (p_tenant_id, p_state_key, p_state_data, true, p_expires_at)
  ON CONFLICT (tenant_id, state_key)
  DO UPDATE SET
    state_data = p_state_data,
    expires_at = p_expires_at,
    updated_at = NOW()
  RETURNING state_id INTO v_state_id;

  RETURN v_state_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Functions for Performance Monitoring
CREATE OR REPLACE FUNCTION record_performance_metric(
  p_app_id UUID,
  p_tenant_id UUID,
  p_metric_type TEXT,
  p_metric_value NUMERIC,
  p_metric_unit TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_metric_id UUID;
BEGIN
  INSERT INTO performance_metrics (app_id, tenant_id, metric_type, metric_value, metric_unit)
  VALUES (p_app_id, p_tenant_id, p_metric_type, p_metric_value, p_metric_unit)
  RETURNING metric_id INTO v_metric_id;

  RETURN v_metric_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Functions for Error Logging
CREATE OR REPLACE FUNCTION log_error(
  p_app_id UUID,
  p_tenant_id UUID,
  p_error_type TEXT,
  p_error_message TEXT,
  p_stack_trace TEXT DEFAULT NULL,
  p_context JSONB DEFAULT '{}'::jsonb,
  p_severity TEXT DEFAULT 'medium'
)
RETURNS UUID AS $$
DECLARE
  v_error_id UUID;
BEGIN
  INSERT INTO error_logs (app_id, tenant_id, error_type, error_message, stack_trace, context, severity)
  VALUES (p_app_id, p_tenant_id, p_error_type, p_error_message, p_stack_trace, p_context, p_severity)
  RETURNING error_id INTO v_error_id;

  RETURN v_error_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Views for Common Queries
CREATE VIEW app_performance_summary AS
SELECT
  a.app_id,
  a.name as app_name,
  t.name as tenant_name,
  COUNT(pm.metric_id) as metric_count,
  AVG(pm.metric_value) as avg_metric_value,
  MAX(pm.timestamp) as last_metric_time
FROM apps a
JOIN tenants t ON a.tenant_id = t.tenant_id
LEFT JOIN performance_metrics pm ON a.app_id = pm.app_id
GROUP BY a.app_id, a.name, t.name;

CREATE VIEW app_error_summary AS
SELECT
  a.app_id,
  a.name as app_name,
  t.name as tenant_name,
  COUNT(el.error_id) as error_count,
  COUNT(CASE WHEN el.severity = 'critical' THEN 1 END) as critical_errors,
  MAX(el.created_at) as last_error_time
FROM apps a
JOIN tenants t ON a.tenant_id = t.tenant_id
LEFT JOIN error_logs el ON a.app_id = el.app_id
GROUP BY a.app_id, a.name, t.name;

-- Comments for Documentation
COMMENT ON TABLE tenants IS 'Multi-tenant organization management';
COMMENT ON TABLE users IS 'User accounts with role-based access control';
COMMENT ON TABLE manifests IS 'App manifest definitions with versioning';
COMMENT ON TABLE apps IS 'Installed apps per tenant with status tracking';
COMMENT ON TABLE entities IS 'Data entities managed by apps';
COMMENT ON TABLE events IS 'Event-driven architecture event storage';
COMMENT ON TABLE event_subscriptions IS 'App event subscription management';
COMMENT ON TABLE audit_logs IS 'Comprehensive audit trail for compliance';
COMMENT ON TABLE security_contexts IS 'App security context and quota management';
COMMENT ON TABLE state_bus IS 'Inter-app state management and sharing';
COMMENT ON TABLE performance_metrics IS 'App performance monitoring data';
COMMENT ON TABLE error_logs IS 'App error tracking and logging';

COMMENT ON FUNCTION create_security_context IS 'Creates a new security context for an app';
COMMENT ON FUNCTION set_shared_state IS 'Sets shared state accessible across apps';
COMMENT ON FUNCTION record_performance_metric IS 'Records performance metrics for monitoring';
COMMENT ON FUNCTION log_error IS 'Logs application errors with context';
