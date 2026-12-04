# EC2 deployment from GitHub Actions

This repository publishes a tested image to GHCR. The workflow waits for approval in the existing `Production` environment, assumes a short-lived AWS role through GitHub OIDC, and asks Systems Manager to deploy the image **by digest** to one EC2 instance. The EC2 host does not need an inbound SSH rule for GitHub runners.

CD is enabled with the repository variable `CD_ENABLED=true`. Set it to `false` to pause deployment. To recreate this setup in another account, configure the items below before enabling it. Keep `ansible/deploy-image.yml` as the manual deployment path from WSL.

## 1. Manual release fallback

After the quality, container smoke, and publish jobs succeed, copy the `ghcr.io/mihntriet/portfolio@sha256:...` reference from the run summary. From WSL, deploy and then repeat the same command:

```bash
ansible-playbook -i ansible/inventory.ini ansible/deploy-image.yml \
  -e 'image_ref=ghcr.io/mihntriet/portfolio@sha256:REPLACE_WITH_64_HEX_CHARACTERS'
```

The repeat run should report `changed=0`. Check the homepage and `/Doan-Minh-Triet-CV.pdf` from the public EC2 address on port 8080. The package must permit an anonymous GHCR pull for the CD script below; the recorded package did, but verify the current package visibility in GitHub.

## 2. Make the instance available to Systems Manager

In the AWS Console, find the EC2 **Instance ID** and **Region**. On Amazon Linux 2023, check `sudo systemctl status amazon-ssm-agent`. Attach an EC2 instance profile with the AWS-managed `AmazonSSMManagedInstanceCore` policy, or add that policy to an existing suitable instance role. Confirm the instance appears as an online managed node in Systems Manager Fleet Manager. It must be able to reach the regional Systems Manager endpoints over HTTPS. [AWS setup instructions](https://docs.aws.amazon.com/systems-manager/latest/userguide/setup-instance-permissions.html).

Before connecting GitHub, use Systems Manager Run Command with `AWS-RunShellScript` on **this instance only** to run `uname -m`. The expected output is `x86_64`. If it is not online, resolve the agent, role, Region, and network setup first.

## 3. Give GitHub temporary, scoped AWS access

In IAM, add `https://token.actions.githubusercontent.com` as an OIDC provider with audience `sts.amazonaws.com` if it does not already exist. Create a role for GitHub Actions. Replace `ACCOUNT_ID` in this trust policy with your AWS account ID:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {
      "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
    },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:mihntriet/Portfolio:environment:Production"
      }
    }
  }]
}
```

Attach this permissions policy to that role. Replace `REGION`, `ACCOUNT_ID`, and `INSTANCE_ID` with the real values. It can send the AWS-owned shell document only to this EC2 instance and read the command result:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "ssm:SendCommand",
      "Resource": [
        "arn:aws:ssm:REGION::document/AWS-RunShellScript",
        "arn:aws:ec2:REGION:ACCOUNT_ID:instance/INSTANCE_ID"
      ]
    },
    {
      "Effect": "Allow",
      "Action": "ssm:GetCommandInvocation",
      "Resource": "*"
    }
  ]
}
```

GitHub's [AWS OIDC guide](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws) explains the `aud` and `sub` conditions. The environment name in the trust policy must match `Production` exactly. This repository was created before July 15, 2026 and currently uses the default name-based OIDC subject; recheck the trust policy if the repository opts in to immutable subjects or is renamed or transferred. Do not create a long-lived AWS access key for this workflow.

## 4. Configure the GitHub deployment gate

In this repository's **Settings → Environments**, configure the existing `Production` environment. Restrict deployment to `main` and add your account as a required reviewer. For a one-person repository, leave **Prevent self-review** disabled so you can approve your own deployment. [GitHub environment guide](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

Add these **environment variables** to `Production`:

| Name | Value |
| --- | --- |
| `AWS_REGION` | EC2 Region, such as `ap-southeast-2` |
| `EC2_INSTANCE_ID` | The one target `i-...` instance |
| `AWS_ROLE_ARN` | ARN of the scoped GitHub OIDC role |

Finally, in **Settings → Secrets and variables → Actions → Variables**, set the **repository variable** `CD_ENABLED=true`. The deploy job is skipped while this variable is absent or different from `true`. Set it only after the instance, IAM role, and environment are ready. This repository has all three environment variables configured and CD enabled.

## 5. Verify a release

Push a change to `main`. The workflow must pass quality and Docker smoke checks, publish the tested image, then wait for your environment approval. After approval, the deploy job invokes `scripts/ssm-deploy.sh`, which sends `scripts/deploy-image.sh` to EC2 through SSM. It prints the SSM command ID, status, and deployment output in the job log and summary.

The on-host script checks the digest and CPU architecture, rejects an unrelated container, tests the new image on a temporary loopback port, then switches port 8080. It checks the homepage and CV. A failed candidate leaves the current site untouched. If the check after cutover fails, it attempts to restore the previous local image and marks the job failed. A repeat with the same healthy image reports `changed=0`.

The [first successful reviewed deployment](https://github.com/mihntriet/Portfolio/actions/runs/47340112277) and its digest, SSM command ID, and public HTTP checks are recorded in `ansible/CASE_STUDY.md`. Test the failure path in a controlled lab before claiming rollback has been observed in production. The existing Ansible playbook remains available to deploy or restore a known digest manually.
