# DevOps Portfolio

[![CI](https://github.com/mihntriet/Portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mihntriet/Portfolio/actions/workflows/ci.yml)

A portfolio for DevOps internship applications, centered on one documented delivery project: this website. The page links directly to its source, CI run, deployment notes, and CV. It distinguishes tools I have used from Terraform and Kubernetes, which I am still learning.

## Delivery path

1. GitHub Actions runs lint, tests, Vite build, Docker build, and an HTTP smoke test.
2. The tested image is published to GHCR on `main` with a commit tag and immutable digest.
3. From Ubuntu in WSL, Ansible deploys that digest to Docker on Amazon Linux 2023 EC2 and checks the HTTP response.

The [deployment case study](ansible/CASE_STUDY.md) records observed runs, including an unchanged second deployment (`changed=0`). The [EC2 guide](ansible/README.md) covers the inventory, bootstrap, image promotion, and rollback procedure. Deployment is currently started manually. The public endpoint is an HTTP lab on port 8080; HTTPS remains future work.

The [CD setup guide](docs/CD_SETUP.md) describes the GitHub Actions deployment job. It is gated by the `production` environment and stays disabled until `CD_ENABLED=true` is configured after AWS Systems Manager and OIDC are ready. The workflow also runs deployment safety checks against a fake Docker host before publishing an image.

## Stack

- Site: React 19, Vite, semantic HTML, and a small CSS theme.
- Delivery: GitHub Actions, GHCR, Docker, Nginx, Ansible, and AWS EC2.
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

## Deploy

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
