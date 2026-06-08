variable "bucket_name" {
  description = "Name of the S3 bucket for QA reports"
  type        = string
  default     = "qa-test-reports"
}

variable "lifecycle_days" {
  description = "Number of days to retain versioned run folders (history under latest is kept)."
  type        = number
  default     = 90
}

variable "prefix" {
  description = "Key prefix for automation artifacts within the bucket (e.g., automation/web)."
  type        = string
  default     = "automation/"
}

