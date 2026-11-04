# Aiven services stack (Terraform)

Provisions four Aiven services with the official [`aiven/aiven`](https://registry.terraform.io/providers/aiven/aiven/latest/docs) provider:

| File | Service | Resource |
|---|---|---|
| `services.tf` | PostgreSQL | `aiven_pg` |
| `services.tf` | Valkey (Redis-compatible, **allkeys-lru eviction**) | `aiven_valkey` |
| `services.tf` | OpenSearch (Elasticsearch-compatible) + Dashboards | `aiven_opensearch` |
| `services.tf` | Apache Kafka 4.0 + Karapace schema registry | `aiven_kafka` |
| `kafka.tf` | Demo topic `events` + Avro schema | `aiven_kafka_topic`, `aiven_kafka_schema` |

> `aiven_redis` and `aiven_elasticsearch` are **deprecated** by Aiven; this stack
> uses their supported replacements (`aiven_valkey`, `aiven_opensearch`).

## Free tier defaults

- PostgreSQL / Valkey / OpenSearch: plan `free-1-1gb` (1 CPU, 1 GB RAM)
- Kafka: plan `free-0` (Karapace schema registry included, 250 KiB/s in/out)
- On the free tier **Aiven manages the cloud** — leave `cloud_name = ""`.
- One free service per type per organization, one at a time of each type.
- Upgrading later is a single plan change in `terraform.tfvars`.

## Usage

```bash
export AIVEN_API_TOKEN="your-aiven-api-token"   # https://console.aiven.io/profile/authentication

terraform init
terraform validate
terraform plan  -var="aiven_project=YOUR_PROJECT_NAME"
terraform apply -var="aiven_project=YOUR_PROJECT_NAME"

terraform output                        # non-sensitive info
terraform output -raw pg_service_uri    # sensitive creds
```

## Switching to a paid plan

```hcl
cloud_name      = "google-europe-west1"
pg_plan         = "startup-4"
valkey_plan     = "startup-4"
opensearch_plan = "startup-4"
kafka_plan      = "startup-4"
kafka_topic_partitions = 3
kafka_topic_replication = 3
```

List valid plans for your region: `avn service plans --service-type pg --cloud google-europe-west1`.

## Valkey eviction (Redis)

`services.tf` sets `valkey_maxmemory_policy = "allkeys-lru"`: when the memory
limit is reached, **least-recently-used keys are evicted across the entire
keyspace** — ideal for a cache workload. Other options: `volatile-lru`
(only keys with an expiry), `allkeys-lfu` (frequency-based), `noeviction`.
