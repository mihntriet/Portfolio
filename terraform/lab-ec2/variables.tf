variable "aws_region" {
  description = "AWS Region for this short-lived lab."
  type        = string
  default     = "ap-southeast-2"
}

variable "instance_type" {
  description = "EC2 instance type for the lab. Check eligibility and pricing in your account before applying."
  type        = string
  default     = "t3.micro"
}

variable "lab_stage" {
  description = "Change this tag from initial to verified to practice a safe in-place update."
  type        = string
  default     = "initial"
}
