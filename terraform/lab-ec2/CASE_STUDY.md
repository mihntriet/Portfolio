# Terraform EC2 lifecycle lab

On 2026-12-04, I used Terraform from AWS CloudShell to create, inspect, update, and destroy an isolated EC2 lab in `ap-southeast-2`. This exercise was separate from the EC2 instance serving my portfolio. The lab did not provision or deploy the live website.

## Scope

The [configuration](main.tf) reads the account's default VPC, a default subnet, and the public Amazon Linux 2023 AMI parameter. It manages six resources:

1. An IAM role trusted by EC2.
2. An attachment of `AmazonSSMManagedInstanceCore` to that role.
3. An instance profile for the role.
4. A security group with no inbound rules.
5. An outbound TCP 443 rule for Systems Manager connectivity.
6. One `t3.micro` Amazon Linux 2023 EC2 instance with an encrypted, delete-on-termination root volume and IMDSv2 required.

The instance had a public IPv4 address for outbound access to Systems Manager. The provider was restricted to AWS account `814137750849`; the existing portfolio host was never imported into this Terraform state. Local state and saved plans stayed in CloudShell and were excluded from Git.

## Recorded results

| Step | Observed result |
| --- | --- |
| `terraform version` | Terraform `1.17.3` on `linux_amd64` |
| `terraform init -lockfile=readonly` | AWS provider `6.75.0` installed from the committed lock file |
| `terraform validate` | `Success! The configuration is valid.` |
| Initial plan | `Plan: 6 to add, 0 to change, 0 to destroy.` |
| Apply | `Apply complete! Resources: 6 added, 0 changed, 0 destroyed.` |
| SSM check | New instance reported `Online` |
| SSM Run Command | `Success`; Amazon Linux 2023, `x86_64`, `amazon-ssm-agent` `active` |
| Plan after creation | `No changes. Your infrastructure matches the configuration.` |
| Tag update plan | `Plan: 0 to add, 4 to change, 0 to destroy.`; only `LabStage` changed from `initial` to `verified` in place |
| State before cleanup | EC2 `LabStage = "verified"` |
| Destroy plan | `Plan: 0 to add, 0 to change, 6 to destroy.`; only lab resources listed |
| Destroy apply | `Apply complete! Resources: 0 added, 0 changed, 6 destroyed.` |
| Final state check | `terraform state list` printed no resources |

The update demonstrated that a tag change can be applied without replacing the EC2 instance. The destroy step removed the lab resources from Terraform state after the provider reported successful deletion.

## Boundaries and lessons

This was a short-lived learning lab using the default VPC and local Terraform state. It did not use a remote backend, create a VPC, deploy an application, or manage the portfolio's existing EC2 instance. I kept the state in the same CloudShell working directory for the full create-to-destroy sequence; Terraform commands must run in CloudShell rather than an EC2 Instance Connect shell. The [runbook](README.md) contains the commands and cleanup procedure.
