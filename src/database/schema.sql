-- PerfectGift Database Schema
-- Run this in Supabase SQL Editor or via migration tool

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles (users authenticated via Supabase Auth)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supabase_user_id UUID UNIQUE NOT NULL,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_supabase_user_id ON profiles(supabase_user_id);

-- Merchant Sources
CREATE TABLE merchant_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Product URLs
CREATE TABLE product_urls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  url TEXT UNIQUE NOT NULL,
  normalized_url TEXT NOT NULL,
  merchant_source_id UUID REFERENCES merchant_sources(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_urls_normalized_url ON product_urls(normalized_url);
CREATE INDEX idx_product_urls_merchant_source_id ON product_urls(merchant_source_id);

-- Product Snapshots
CREATE TABLE product_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_url_id UUID REFERENCES product_urls(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  price_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  return_window_days INTEGER NOT NULL DEFAULT 7,
  availability_status TEXT NOT NULL DEFAULT 'unknown',
  snapshot_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_snapshots_product_url_id ON product_snapshots(product_url_id);
CREATE INDEX idx_product_snapshots_created_at ON product_snapshots(created_at DESC);

-- Addresses
CREATE TABLE addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id) NOT NULL,
  label TEXT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'IN',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_addresses_profile_id ON addresses(profile_id);

-- Gift Orders
CREATE TYPE gift_order_status AS ENUM (
  'draft',
  'quoted',
  'payment_pending',
  'paid',
  'queued_for_ops',
  'placed',
  'shipped_to_a',
  'delivered_to_a',
  'return_portal_ready',
  'closed',
  'canceled',
  'cancel_requested'
);

CREATE TABLE gift_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_code TEXT UNIQUE NOT NULL,
  profile_id UUID REFERENCES profiles(id) NOT NULL,
  product_snapshot_id UUID REFERENCES product_snapshots(id) NOT NULL,
  shipping_address_id UUID REFERENCES addresses(id) NOT NULL,
  event_date DATE NOT NULL,
  desired_delivery_start DATE NOT NULL,
  desired_delivery_end DATE NOT NULL,
  status gift_order_status NOT NULL DEFAULT 'draft',
  quote_amount_cents INTEGER,
  quote_currency TEXT NOT NULL DEFAULT 'INR',
  delivered_to_a_at TIMESTAMPTZ,
  return_eligible_until TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gift_orders_profile_id ON gift_orders(profile_id);
CREATE INDEX idx_gift_orders_order_code ON gift_orders(order_code);
CREATE INDEX idx_gift_orders_status ON gift_orders(status);
CREATE INDEX idx_gift_orders_product_snapshot_id ON gift_orders(product_snapshot_id);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_order_id UUID REFERENCES gift_orders(id) NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  external_payment_id TEXT,
  captured_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_gift_order_id ON payments(gift_order_id);
CREATE INDEX idx_payments_status ON payments(status);

-- Recipient Invites
CREATE TABLE recipient_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_order_id UUID REFERENCES gift_orders(id) NOT NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  magic_token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recipient_invites_gift_order_id ON recipient_invites(gift_order_id);
CREATE INDEX idx_recipient_invites_magic_token_hash ON recipient_invites(magic_token_hash);
CREATE INDEX idx_recipient_invites_expires_at ON recipient_invites(expires_at);

-- Return Requests
CREATE TYPE return_request_status AS ENUM (
  'initiated',
  'pickup_scheduled',
  'picked_up',
  'refunded_to_pg',
  'payout_sent',
  'replacement_ordered',
  'completed',
  'rejected'
);

CREATE TABLE return_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_order_id UUID REFERENCES gift_orders(id) NOT NULL,
  status return_request_status NOT NULL DEFAULT 'initiated',
  reason TEXT,
  choice TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_return_requests_gift_order_id ON return_requests(gift_order_id);
CREATE INDEX idx_return_requests_status ON return_requests(status);

-- Ops Tasks
CREATE TYPE ops_task_type AS ENUM (
  'place_order',
  'cancel_order',
  'schedule_pickup',
  'process_refund',
  'send_payout',
  'order_replacement'
);

CREATE TYPE ops_task_status AS ENUM (
  'open',
  'claimed',
  'completed',
  'failed'
);

CREATE TABLE ops_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_type ops_task_type NOT NULL,
  status ops_task_status NOT NULL DEFAULT 'open',
  gift_order_id UUID REFERENCES gift_orders(id),
  return_request_id UUID REFERENCES return_requests(id),
  assigned_to TEXT,
  priority INTEGER NOT NULL DEFAULT 5,
  metadata JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  claimed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_ops_tasks_status ON ops_tasks(status);
CREATE INDEX idx_ops_tasks_task_type ON ops_tasks(task_type);
CREATE INDEX idx_ops_tasks_gift_order_id ON ops_tasks(gift_order_id);
CREATE INDEX idx_ops_tasks_return_request_id ON ops_tasks(return_request_id);

-- Merchant Orders
CREATE TABLE merchant_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_order_id UUID REFERENCES gift_orders(id) NOT NULL,
  merchant_order_id TEXT NOT NULL,
  tracking_id TEXT,
  tracking_url TEXT,
  status TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_merchant_orders_gift_order_id ON merchant_orders(gift_order_id);
CREATE INDEX idx_merchant_orders_merchant_order_id ON merchant_orders(merchant_order_id);

-- Notification Logs
CREATE TABLE notification_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_email TEXT NOT NULL,
  recipient_phone TEXT,
  notification_type TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  external_id TEXT,
  metadata JSONB,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_logs_recipient_email ON notification_logs(recipient_email);
CREATE INDEX idx_notification_logs_status ON notification_logs(status);
CREATE INDEX idx_notification_logs_created_at ON notification_logs(created_at DESC);

-- Audit Events (append-only)
CREATE TABLE audit_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  actor_id TEXT,
  before_state JSONB,
  after_state JSONB,
  changes JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_events_entity_type_id ON audit_events(entity_type, entity_id);
CREATE INDEX idx_audit_events_event_type ON audit_events(event_type);
CREATE INDEX idx_audit_events_created_at ON audit_events(created_at DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_urls_updated_at BEFORE UPDATE ON product_urls
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON addresses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_gift_orders_updated_at BEFORE UPDATE ON gift_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_return_requests_updated_at BEFORE UPDATE ON return_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ops_tasks_updated_at BEFORE UPDATE ON ops_tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_merchant_orders_updated_at BEFORE UPDATE ON merchant_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

