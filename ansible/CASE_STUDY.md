# EC2 deployment case study

## Goal and setup

Deploy this portfolio reproducibly to an Amazon Linux 2023 EC2 instance. The site is built as a Docker image and served by Nginx on port 8080. The lab began with Ansible from Ubuntu in WSL and now includes a reviewed GitHub Actions deployment through AWS OIDC and Systems Manager. Terraform and Kubernetes are outside this lab.

## Implementation

1. `bootstrap-amazon-linux.yml` installs Docker from the Amazon Linux repository and enables the service.
2. `deploy.yml` checks that it owns the target directory and container, copies the build inputs from WSL, builds `portfolio:lab`, and starts `my-portfolio-app` with a restart policy.
3. The deploy playbook requests `http://127.0.0.1:8080/` on the instance and checks that the expected page was served.
4. GitHub Actions runs lint, tests, a production build, and a Docker HTTP smoke test. On `main`, it transfers the tested image to a publish job, pushes it to GHCR, and records its immutable digest.
5. The `Production` job uses OIDC to assume a scoped AWS role, then sends a Systems Manager command to deploy the verified digest. The on-host script checks container ownership, tests a candidate on a loopback port, switches port 8080, and checks the homepage and CV. If the check after switching fails, it attempts to restore the previous image.
6. `deploy-image.yml` remains a manual Ansible fallback for a known digest.

The real SSH key and inventory are kept outside Git. The browser check reached the site through the instance's public address on port 8080.

## Observed results

Logs from two consecutive runs of `ansible/deploy.yml` on 2026-11-06 show the result. The first run copied files, built the image, and started the container:

```text
portfolio-ec2 : ok=15 changed=6 unreachable=0 failed=0 skipped=0
```

The second run copied no files, skipped the image build, kept the container running, and passed the HTTP checks:

```text
portfolio-ec2 : ok=14 changed=0 unreachable=0 failed=0 skipped=1
```

This demonstrates idempotence for the unchanged source and host state in this lab. It does not establish behavior for every future configuration change.

After updating the portfolio content and installing `community.docker` 4.8.9, another deployment completed with `ok=15 changed=4 unreachable=0 failed=0 skipped=0`. The playbook copied the changed `index.html` and `src`, rebuilt the image, updated the container, and passed both HTTP checks.

The following run with the same source and collection version completed without changes or warnings:

```text
portfolio-ec2 : ok=14 changed=0 unreachable=0 failed=0 skipped=1
```

The image build was skipped, the container remained `ok`, and both HTTP checks passed.

## Verified image promotion

The [GitHub Actions run for commit `3f0e845`](https://github.com/mihntriet/Portfolio/actions/runs/43422450291) completed all three jobs successfully: quality checks, Docker smoke test, and GHCR publication. The image reference recorded for this release was:

```text
ghcr.io/mihntriet/portfolio@sha256:f3ca1b39845367b8cee77922b7dfdfef3812a5463bc0160f3ff130330aa277a8
```

On 2026-11-13, the first run of `ansible/deploy-image.yml` on the Amazon Linux 2023 EC2 host pulled this digest, replaced the Ansible-managed container, and passed its local HTTP and page-content checks:

```text
portfolio-ec2 : ok=13 changed=4 unreachable=0 failed=0 skipped=1 rescued=0 ignored=0
```

An external HTTP request to the instance's public port 8080 returned status 200 and the expected page marker. The second run with the same digest did not pull or replace anything:

```text
portfolio-ec2 : ok=10 changed=0 unreachable=0 failed=0 skipped=4 rescued=0 ignored=0
```

This establishes idempotence for this image and host state. The rollback path is implemented but has not been exercised by an observed failure.

## CD readiness check

On 2026-12-04, [CI run `47321911987`](https://github.com/mihntriet/Portfolio/actions/runs/47321911987) passed lint, tests, build, the Docker HTTP smoke test, and GHCR publication. The CD job was deliberately skipped while the AWS access path was being prepared.

The Amazon Linux 2023 instance now has an IAM instance profile with `AmazonSSMManagedInstanceCore`; Systems Manager reports it `Online`. A Run Command using `AWS-RunShellScript` completed with `Status: Success` and `uname -m` returned `x86_64`. GitHub's `Production` environment requires approval from the repository owner and accepts deployments from `main`. The AWS OIDC role trusts only that repository and environment and can send the shell document only to this instance.

## First reviewed CD release

On 2026-12-04, [GitHub Actions run `47340112277`](https://github.com/mihntriet/Portfolio/actions/runs/47340112277) passed all four jobs: quality, Docker smoke test, GHCR publication, and deployment. The deployment job started after `Production` approval and obtained temporary AWS credentials through OIDC. Systems Manager command `5e094081-949f-4843-89f4-7ddf06c5a438` returned `Status: Success` and reported:

```text
Serving ghcr.io/mihntriet/portfolio@sha256:240a4d956cfe23582878004a168762066d96a4d8419d399db8f7bccfbc2ce7d7; changed=1
```

The public EC2 endpoint returned HTTP 200 with the new page title `Doan Minh Triet | DevOps Intern Candidate`. The CV URL returned HTTP 200, `application/pdf`, and the `%PDF-` file signature. Before this release, the same URL returned HTML from the SPA fallback. This verifies one successful reviewed CD release and its public result.

## Compatibility note

The first two runs succeeded but warned that `community.docker` 5.4.0 does not support the WSL control node's Ansible 2.16.3. The repository now pins the compatible 4.8.9 collection in `requirements.yml`. After installing 4.8.9, the next two deployment runs completed without the collection compatibility warning. The final run also had no interpreter discovery warning; the inventory template explicitly selects `/usr/bin/python3` for Amazon Linux 2023.

## Current limits

The older `deploy.yml` still builds on EC2 from the local workspace, including uncommitted changes, and will switch the container away from the GHCR release if run again. The first GitHub Actions smoke test failed on a connection reset just after starting the container; the retry and diagnostic update passed in the [next run on `main`](https://github.com/mihntriet/Portfolio/actions/runs/42351969216). The endpoint uses HTTP on port 8080. HTTPS and monitoring remain future work. The CD rollback behavior passes a simulated Docker-host test in CI, but a failure and recovery have not been observed on EC2.
