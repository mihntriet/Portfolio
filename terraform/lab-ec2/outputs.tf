output "instance_id" {
  description = "ID of the temporary lab instance."
  value       = aws_instance.lab.id
}

output "ssm_start_session" {
  description = "Run after the instance appears as Online in Systems Manager."
  value       = "aws ssm start-session --region ${var.aws_region} --target ${aws_instance.lab.id}"
}
