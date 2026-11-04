locals {
  project = data.aiven_project.main.project
  # Free tier: cloud_name must be omitted (Aiven picks the cloud).
  # Paid plans: set var.cloud_name to e.g. "google-europe-west1".
  cloud_name = var.cloud_name == "" ? null : var.cloud_name
}

# -----------------------------------------------------------------------------
# PostgreSQL
# -----------------------------------------------------------------------------
resource "aiven_pg" "pg" {
  project      = local.project
  service_name = "${var.name_prefix}-pg"
  cloud_name   = local.cloud_name
  plan         = var.pg_plan

  termination_protection  = var.termination_protection
  maintenance_window_dow  = var.maintenance_window_dow
  maintenance_window_time = var.maintenance_window_time

  pg_user_config {
    ip_filter_string = var.allowed_ip_ranges

    pg {
      # Free tier caps max_connections at 20; raise only on a paid plan.
      idle_in_transaction_session_timeout = 300
      log_min_duration_statement          = -1
    }
  }
}

# -----------------------------------------------------------------------------
# Valkey (Redis-compatible) — with LRU eviction
# -----------------------------------------------------------------------------
resource "aiven_valkey" "valkey" {
  project      = local.project
  service_name = "${var.name_prefix}-valkey"
  cloud_name   = local.cloud_name
  plan         = var.valkey_plan

  termination_protection  = var.termination_protection
  maintenance_window_dow  = var.maintenance_window_dow
  maintenance_window_time = var.maintenance_window_time

  valkey_user_config {
    ip_filter_string = var.allowed_ip_ranges

    # Cache job eviction: evict least-recently-used keys across the whole
    # keyspace when maxmemory is reached. (Free tier sets maxmemory to 50%.)
    valkey_maxmemory_policy = "allkeys-lru"
  }
}

# -----------------------------------------------------------------------------
# OpenSearch (Elasticsearch-compatible)
# -----------------------------------------------------------------------------
resource "aiven_opensearch" "opensearch" {
  project      = local.project
  service_name = "${var.name_prefix}-opensearch"
  cloud_name   = local.cloud_name
  plan         = var.opensearch_plan

  termination_protection  = var.termination_protection
  maintenance_window_dow  = var.maintenance_window_dow
  maintenance_window_time = var.maintenance_window_time

  # NOTE: OpenSearch on the free-4-20 plan rejects ip_filter via the API
  # ("Advanced configuration is restricted for free tier services") — firewall
  # is only configurable from the console UI on this plan. PG/Valkey/Kafka
  # free tiers DO accept ip_filter.
}

# -----------------------------------------------------------------------------
# Kafka (with Karapace schema registry)
# -----------------------------------------------------------------------------
resource "aiven_kafka" "kafka" {
  project      = local.project
  service_name = "${var.name_prefix}-kafka"
  cloud_name   = local.cloud_name
  plan         = var.kafka_plan

  termination_protection = var.termination_protection
  # NOTE: free-0 plan does not allow a maintenance window to be defined.

  kafka_user_config {
    ip_filter_string = var.allowed_ip_ranges

    # Kafka 4.3 is the version shipped with the Aiven free tier.
    # NOTE: kafka_version and schema_registry are top-level kafka_user_config
    # arguments (not inside the kafka block).
    kafka_version = "4.3"
    # Karapace (included on the free tier) hosts the schema registry.
    schema_registry = true
  }
}
