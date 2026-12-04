# DevOps Portfolio

[![CI](https://github.com/mihntriet/Portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mihntriet/Portfolio/actions/workflows/ci.yml)

A portfolio for DevOps internship applications, centered on the delivery of this website. The page links to its source, CI run, deployment notes, a separate Terraform lab, and CV. Terraform is documented as a completed learning lab; Kubernetes remains theory.

## Delivery path

1. GitHub Actions runs lint, tests, Vite build, Docker build, and an HTTP smoke test.
2. The tested image is published to GHCR on `main` with a commit tag and immutable digest.
3. The `Production` environment waits for the repository owner's approval. GitHub Actions then assumes a scoped AWS role through OIDC and sends the digest to Amazon Linux 2023 EC2 through Systems Manager.
4. The deployment checks the homepage and CV on EC2. The Ansible digest playbook remains a manual fallback.

The [deployment case study](ansible/CASE_STUDY.md) records the [first successful gated CD run](https://github.com/mihntriet/Portfolio/actions/runs/47340112277), public HTTP and PDF checks, and an unchanged second Ansible deployment (`changed=0`). The [EC2 guide](ansible/README.md) covers bootstrap, manual image promotion, and recovery. The public endpoint is an HTTP lab on port 8080; HTTPS remains future work.

The [CD setup guide](docs/CD_SETUP.md) documents the `Production` approval gate, scoped OIDC role, Systems Manager command, and `CD_ENABLED` switch. The workflow also runs deployment safety checks against a simulated Docker host before publishing an image.

## Terraform learning lab

The [isolated EC2 lab](terraform/lab-ec2/README.md) contains the Terraform configuration and runbook. Its [case study](terraform/lab-ec2/CASE_STUDY.md) records the observed create, SSM verification, no-change plan, tag update, and cleanup. The live portfolio instance is not managed by Terraform.

## Stack

- Site: React 19, Vite, semantic HTML, and a small CSS theme.
- Delivery: GitHub Actions, GHCR, Docker, Nginx, Ansible, AWS EC2, IAM OIDC, and Systems Manager.
- Infrastructure lab: Terraform, EC2, IAM instance profile, security group, and Systems Manager.
- Contact: direct email, GitHub, and LinkedIn links.

## Run locally

```bash
npm ci
npm run dev
```

Open `http://localhost:5173`. Run the same code checks used in CI:

```bash
npm run lint
npm test
npm run build
```

The current CV is served from `public/Doan-Minh-Triet-CV.pdf`. When it is updated, replace that file and check the site's CV link.

## Manual deployment fallback

Follow [the EC2 guide](ansible/README.md) for credentials and inventory setup. Once CI publishes a new image, copy its digest from the workflow summary and run the digest-based deployment from WSL:

```bash
ansible-playbook -i ansible/inventory.ini ansible/deploy-image.yml \
  -e 'image_ref=ghcr.io/mihntriet/portfolio@sha256:<digest>'
```

The separate `ansible/deploy.yml` playbook builds from local files on EC2. Running it after a GHCR deployment switches the site to that local build.

## Container checks

```bash
docker build -t portfolio:local .
docker run --rm -d -p 8080:80 --name portfolio-local portfolio:local
curl --fail http://localhost:8080/
docker stop portfolio-local
```

Nginx serves the static site and falls back to `index.html` for application routes.
