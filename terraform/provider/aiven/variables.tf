variable "aiven_api_token" {
  description = "Aiven API token (dev convenience; set in gitignored terraform.tfvars or AIVEN_API_TOKEN env var)."
  type        = string
  default     = ""
  sensitive   = true
}

variable "aiven_project" {
  description = "Name of your existing Aiven project. Required."
  type        = string

  validation {
    condition     = length(var.aiven_project) > 0
    error_message = "aiven_project must be set (terraform apply -var='aiven_project=your-project')."
  }
}

variable "name_prefix" {
  description = "Prefix used for all Aiven service names."
  type        = string
  default     = "learninglab"
}

# --- Cloud & plans -----------------------------------------------------------
# Free tier does not let you pick the cloud provider, but the free plans are
# only hosted in specific regions (NOT in europe). Pick an Asia-Pacific cloud:
#   aws-ap-southeast-1 (Singapore) | do-sgp (DigitalOcean SG)
#   google-asia-southeast1 | aws-ap-south-1 (Mumbai)
# For paid plans any cloud works, e.g. "google-europe-west1".
variable "cloud_name" {
  description = "Aiven cloud/region for the free-tier services."
  type        = string
  default     = "do-blr"
}

# Free tier plan codes (from Aiven console, Nov 2026):
#   PostgreSQL free-1-1gb | Valkey free-1 | OpenSearch free-4-20 | Kafka free-0
# Paid examples: startup-4, business-8, etc.
variable "pg_plan" {
  description = "Aiven plan for PostgreSQL."
  type        = string
  default     = "free-1-1gb"
}

variable "valkey_plan" {
  description = "Aiven plan for Valkey (Redis-compatible)."
  type        = string
  default     = "free-1"
}

variable "opensearch_plan" {
  description = "Aiven plan for OpenSearch (Elasticsearch-compatible)."
  type        = string
  default     = "free-4-20"
}

variable "kafka_plan" {
  description = "Aiven plan for Kafka."
  type        = string
  default     = "free-0"
}

# --- Network access ----------------------------------------------------------
# Allowed inbound CIDRs for all services. Default: open to all (free-tier safe).
# Set e.g. ["2401:4900:...:b684/128"] in terraform.tfvars to lock to your IP.
variable "allowed_ip_ranges" {
  description = "CIDR blocks allowed to connect to the services."
  type        = list(string)
  default     = ["0.0.0.0/0", "::/0", "0.0.0.0/1"]
}

# --- Maintenance & protection ------------------------------------------------
variable "termination_protection" {
  description = "Enable termination protection on all services."
  type        = bool
  default     = false
}

variable "maintenance_window_dow" {
  description = "Maintenance window day of week."
  type        = string
  default     = "monday"
}

variable "maintenance_window_time" {
  description = "Maintenance window start time (UTC)."
  type        = string
  default     = "10:00:00"
}

# --- Kafka topic -------------------------------------------------------------
# Free tier Kafka limits: up to 5 topics, each with 2 partitions, retention
# max 3 days.
variable "kafka_topic_partitions" {
  description = "Partitions for the demo topic."
  type        = number
  default     = 2
}

variable "kafka_topic_replication" {
  description = "Replication factor for the demo topic (free tier requires >= 2)."
  type        = number
  default     = 2
}

variable "kafka_topic_retention_ms" {
  description = "Retention for the demo topic, default 3 days (free tier max)."
  type        = string
  default     = "259200000"
}
