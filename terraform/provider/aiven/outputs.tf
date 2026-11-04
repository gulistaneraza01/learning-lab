# --- Connection info (non-sensitive) ----------------------------------------
output "pg_service_uri" {
  value       = aiven_pg.pg.service_uri
  sensitive   = true
  description = "PostgreSQL connection URI (contains credentials)."
}

output "pg_host_port" {
  value = {
    host = aiven_pg.pg.service_host
    port = aiven_pg.pg.service_port
  }
  description = "PostgreSQL host and port (plain)."
}

output "valkey_service_uri" {
  value       = aiven_valkey.valkey.service_uri
  sensitive   = true
  description = "Valkey (Redis) connection URI (contains credentials)."
}

output "opensearch_service_uri" {
  value       = aiven_opensearch.opensearch.service_uri
  sensitive   = true
  description = "OpenSearch connection URI (contains credentials)."
}

output "opensearch_dashboards_uri" {
  value       = aiven_opensearch.opensearch.opensearch[0].opensearch_dashboards_uri
  sensitive   = true
  description = "OpenSearch Dashboards web UI URI."
}

# --- Kafka -------------------------------------------------------------------
output "kafka_service_uri" {
  value = {
    host            = aiven_kafka.kafka.service_host
    port            = aiven_kafka.kafka.service_port
    bootstrap_uris  = aiven_kafka.kafka.kafka[0].uris
    schema_registry = aiven_kafka.kafka.kafka[0].schema_registry_uri
  }
  sensitive   = true
  description = "Kafka bootstrap and schema registry endpoints (may contain credentials)."
}

output "kafka_topic" {
  value = {
    name        = aiven_kafka_topic.events.topic_name
    partitions  = aiven_kafka_topic.events.partitions
    replication = aiven_kafka_topic.events.replication
  }
  description = "Created Kafka topic details."
}
