terraform {
  required_version = ">= 1.5"

  # Remote state with native S3 locking (Terraform >= 1.10).
  # The bucket must pre-exist; it holds sensitive values (service URIs/creds)
  # so it stays private + versioned. Locking: a .tflock object is written
  # during state-modifying operations, blocking concurrent runs.
  backend "s3" {
    bucket       = "learninglab-terraform-state-491085414769"
    key          = "aiven/devel/terraform.tfstate"
    region       = "ap-south-1"
    use_lockfile = true
    encrypt      = true
  }

  required_providers {
    aiven = {
      source  = "aiven/aiven"
      version = ">= 4.0.0, < 5.0.0"
    }
  }
}
