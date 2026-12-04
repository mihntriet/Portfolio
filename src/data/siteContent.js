const repository = 'https://github.com/mihntriet/Portfolio'
const caseStudy = `${repository}/blob/main/ansible/CASE_STUDY.md`
const terraformCaseStudy = `${repository}/blob/main/terraform/lab-ec2/CASE_STUDY.md`
const verifiedRun = 'https://github.com/mihntriet/Portfolio/actions/runs/47340112277'

export const siteContent = {
  name: 'Doan Minh Triet',
  role: 'DevOps intern candidate',
  location: 'Ho Chi Minh City, Vietnam',
  email: 'doanminhtriet0506@gmail.com',
  university: 'University of Science, VNU-HCM',
  resume: '/Doan-Minh-Triet-CV.pdf',
  github: 'https://github.com/mihntriet',
  linkedin: 'https://linkedin.com/in/lio56',
  repository,
  caseStudy,
  terraformCaseStudy,
  verifiedRun,
  terraformLab: {
    title: 'Terraform EC2 lifecycle lab',
    summary: 'I provisioned a separate Amazon Linux 2023 EC2 instance with an IAM instance profile and a security group with no inbound rules. I verified SSM access, updated tags in place, and destroyed all six lab resources.',
    result: '6 created · 4 updated · 6 destroyed',
  },
  project: {
    title: 'A repeatable deployment for this portfolio',
    summary: 'I built a delivery path from a Git commit to an Nginx container on Amazon Linux 2023. The repository includes the workflow, Dockerfile, Ansible playbooks, and a record of the commands that ran.',
    technologies: ['Linux', 'Docker', 'Ansible', 'AWS EC2', 'AWS Systems Manager', 'GitHub Actions', 'GHCR', 'Nginx'],
    stages: [
      { name: 'Source', detail: 'A change is committed and pushed to main.' },
      { name: 'CI', detail: 'GitHub Actions runs lint, tests, build, and a container HTTP smoke test.' },
      { name: 'Registry', detail: 'The tested image is published to GHCR with a commit tag and immutable digest.' },
      { name: 'Deployment', detail: 'After approval, GitHub Actions uses OIDC and Systems Manager to deploy that digest to EC2 and check the response.' },
    ],
    evidence: [
      { value: '4 / 4', label: 'CI and CD jobs passed on main', href: verifiedRun, linkText: 'Inspect run' },
      { value: 'SSM Success', label: 'The reviewed release ran on EC2', href: verifiedRun, linkText: 'Inspect deployment' },
      { value: 'changed=0', label: 'Second Ansible run with the same digest', href: caseStudy, linkText: 'Read deployment log' },
      { value: 'HTTP 200', label: 'Observed from the public EC2 endpoint', href: caseStudy, linkText: 'Read verification' },
    ],
    limits: 'Production releases require review. The endpoint is an HTTP lab on port 8080. Rollback has been tested with a simulated Docker host, but not through an observed EC2 failure.',
  },
  skills: {
    practiced: [
      { name: 'Linux & EC2', detail: 'Amazon Linux 2023 host setup and operation.', href: caseStudy },
      { name: 'Docker & Nginx', detail: 'Multi-stage image, container runtime, and SPA routing.', href: `${repository}/blob/main/Dockerfile` },
      { name: 'Ansible', detail: 'Host bootstrap and deployment pinned to an image digest.', href: `${repository}/blob/main/ansible/deploy-image.yml` },
      { name: 'GitHub Actions', detail: 'CI, GHCR publication, and reviewed OIDC/SSM deployment.', href: verifiedRun },
      { name: 'Terraform', detail: 'Isolated EC2 lab: create, verify, update tags, and destroy.', href: terraformCaseStudy },
    ],
    learning: [
      { name: 'Kubernetes', detail: 'Theory only. No deployment claim yet.' },
    ],
  },
}
