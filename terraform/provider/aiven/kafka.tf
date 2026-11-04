# -----------------------------------------------------------------------------
# Kafka topic: platform events
# (free tier Kafka: up to 5 topics, 2 partitions each, retention max 3 days)
# -----------------------------------------------------------------------------
resource "aiven_kafka_topic" "events" {
  project      = local.project
  service_name = aiven_kafka.kafka.service_name
  topic_name   = "events"
  partitions   = var.kafka_topic_partitions
  replication  = var.kafka_topic_replication

  topic_description = "Demo platform events topic"

  config {
    cleanup_policy = "delete"
    retention_ms   = var.kafka_topic_retention_ms
    # min_insync_replicas must be <= replication factor (free tier = 1 node)
    min_insync_replicas = 1
  }

  tag {
    key   = "env"
    value = "demo"
  }
}

# -----------------------------------------------------------------------------
# Kafka schema (Avro) for the events topic, hosted by Karapace
# -----------------------------------------------------------------------------
resource "aiven_kafka_schema" "events_v1" {
  project             = local.project
  service_name        = aiven_kafka.kafka.service_name
  subject_name        = "${aiven_kafka_topic.events.topic_name}-value"
  compatibility_level = "BACKWARD"

  schema = <<EOT
{
  "doc": "Demo platform event",
  "fields": [
    {
      "default": "",
      "doc": "Unique event identifier",
      "name": "event_id",
      "type": "string"
    },
    {
      "default": 0,
      "doc": "Unix timestamp in milliseconds",
      "name": "occurred_at",
      "type": "long"
    },
    {
      "default": "",
      "doc": "Free-form payload",
      "name": "payload",
      "type": "string"
    }
  ],
  "name": "PlatformEvent",
  "namespace": "com.learninglab.events",
  "type": "record"
}
EOT
}
