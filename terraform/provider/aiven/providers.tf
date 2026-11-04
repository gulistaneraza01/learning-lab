provider "aiven" {
  # Token resolution order:
  #   1. var.aiven_api_token (set in gitignored terraform.tfvars for local dev)
  #   2. AIVEN_API_TOKEN environment variable
  # Generate one at https://console.aiven.io/profile/authentication
  api_token = var.aiven_api_token == "" ? null : var.aiven_api_token
}

data "aiven_project" "main" {
  # Your existing Aiven project where all services will be created.
  project = var.aiven_project
}

