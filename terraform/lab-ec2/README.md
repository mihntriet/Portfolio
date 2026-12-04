# Terraform EC2 learning lab

Status: the lab was created, verified, updated, and destroyed on 2026-12-04. See the [recorded results](CASE_STUDY.md). This lab is separate from the portfolio's running EC2 instance and its GitHub Actions CD workflow.

## What it creates

- One Amazon Linux 2023 x86-64 EC2 instance in the account's **default VPC and a default subnet**.
- One dedicated security group with **no inbound rules** and outbound HTTPS for Systems Manager.
- One dedicated IAM role and instance profile with `AmazonSSMManagedInstanceCore`.

The lab uses the public Amazon Linux AMI parameter and assigns a public IPv4 address so the instance can reach Systems Manager without a NAT gateway. A public IPv4 address and the EC2/EBS resources can incur charges even though the security group has no inbound rule. The AWS provider accepts only account `814137750849`; it does not manage the existing production EC2 instance, VPC, or GitHub deployment role.

## Prerequisites

Use one authenticated AWS CLI environment throughout the exercise. AWS CloudShell is suitable because it already has your console credentials. Run Terraform as `cloudshell-user` in CloudShell; EC2 Instance Connect opens a different shell on the server. The directory holding `terraform.tfstate` must remain available until the lab is destroyed. If Terraform is missing, install it using the [official instructions](https://developer.hashicorp.com/terraform/install). Do not put AWS access keys in this repository. CloudShell has only 1 GB of persistent home storage, so keep the Terraform binary and downloaded provider under `/tmp` while keeping this repository and its state under your home directory. After a new CloudShell session, reinstall the CLI if necessary, export `TF_DATA_DIR` again, and rerun `terraform init` in the **same repository directory** before using the state.

The account needs permission to read EC2/VPC and the public SSM AMI parameter, and to create/delete EC2, security-group, IAM-role, policy-attachment, and instance-profile resources, including `iam:PassRole`. Before proceeding, review [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-create.html) and your account's billing limits. A budget notification is an alert; it does not automatically stop running EC2 resources. Confirm the default VPC exists in `ap-southeast-2`:

```bash
terraform version
aws sts get-caller-identity --query Account --output text
aws ec2 describe-vpcs --region ap-southeast-2 \
  --filters Name=is-default,Values=true \
  --query 'Vpcs[0].VpcId' --output text
```

The account must be `814137750849` and the VPC query must return a `vpc-...` ID. Stop if either differs. The instance type defaults to `t3.micro`; check its availability and pricing for your account before applying.

## Initialize and review

Run from this directory after the files are available in your authenticated shell:

```bash
cp terraform.tfvars.example terraform.tfvars
export TF_DATA_DIR=/tmp/portfolio-terraform-lab-data
terraform init
terraform fmt -check
terraform validate
terraform plan -out=lab.tfplan
terraform show -no-color lab.tfplan
```

The initial plan should create **six lab resources**: an IAM role, policy attachment, instance profile, security group, HTTPS egress rule, and EC2 instance. It must show **zero changes and zero deletions**. Data sources only read the default VPC, subnet IDs, AMI parameter, and IAM policy document. Stop and inspect any different plan.

The committed `.terraform.lock.hcl` pins the provider version and contains checksums for Linux and Windows. The local state, `.terraform/`, plan files, and `terraform.tfvars` are ignored by Git; do not upload them or paste their contents.

## Apply and verify

```bash
terraform apply lab.tfplan
LAB_INSTANCE_ID="$(terraform output -raw instance_id)"
aws ssm describe-instance-information --region ap-southeast-2 \
  --filters "Key=InstanceIds,Values=$LAB_INSTANCE_ID" \
  --query 'InstanceInformationList[0].PingStatus' --output text
```

The SSM result can be `None` briefly after launch. Repeat the last command until it reports `Online`. Then run a read-only command on the lab host:

```bash
LAB_COMMAND_ID="$(aws ssm send-command --region ap-southeast-2 \
  --instance-ids "$LAB_INSTANCE_ID" \
  --document-name AWS-RunShellScript \
  --parameters '{"commands":["cat /etc/os-release","uname -m","systemctl is-active amazon-ssm-agent"]}' \
  --query Command.CommandId --output text)"
aws ssm wait command-executed --region ap-southeast-2 \
  --command-id "$LAB_COMMAND_ID" --instance-id "$LAB_INSTANCE_ID"
aws ssm get-command-invocation --region ap-southeast-2 \
  --command-id "$LAB_COMMAND_ID" --instance-id "$LAB_INSTANCE_ID" \
  --query '{Status:Status,Output:StandardOutputContent,Error:StandardErrorContent}' \
  --output json
terraform plan
```

The command should report Amazon Linux 2023, `x86_64`, and an active agent. The final `terraform plan` should say **No changes**.

## Practice one safe update

Override the initial `lab_stage` value for this plan and subsequent checks:

```bash
terraform plan -var='lab_stage=verified' -out=tag.tfplan
terraform show -no-color tag.tfplan
terraform apply tag.tfplan
terraform plan -var='lab_stage=verified'
```

The saved plan should show only tag updates, with no replacement or deletion. After applying, the final plan should say **No changes**.

## Destroy the lab

Keep the same working directory and state file. Review the destroy plan before applying it:

```bash
terraform state show aws_instance.lab | grep LabStage
terraform plan -destroy -var='lab_stage=verified' -out=destroy.tfplan
terraform show -no-color destroy.tfplan
terraform apply destroy.tfplan
terraform state list
```

The destroy plan must contain only the six lab resources. `terraform state list` should print nothing after destruction. Do not run `terraform destroy` from a different configuration directory or without the state from this lab.

## Evidence for the portfolio

Record the account/region check, resource-only plan summary, SSM `Online` result, OS/architecture command output, both **No changes** plans, tag-only update, and successful destroy. Redact account identifiers if sharing screenshots publicly. Add a short case study and a portfolio link only after these results exist.

References: [AWS AL2023 public AMI parameter](https://docs.aws.amazon.com/linux/al2023/ug/ec2.html), [SSM Agent on AL2023](https://docs.aws.amazon.com/systems-manager/latest/userguide/ami-preinstalled-agent.html), [Terraform state](https://developer.hashicorp.com/terraform/language/state), [Terraform AWS tutorial](https://developer.hashicorp.com/terraform/tutorials/aws-get-started).
