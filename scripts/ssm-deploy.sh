#!/usr/bin/env bash
set -Eeuo pipefail

image_ref=${1:-}
instance_id=${2:-}
region=${3:-}

[[ $image_ref =~ ^ghcr\.io/mihntriet/portfolio@sha256:[0-9a-f]{64}$ ]] || { echo 'Invalid image digest.' >&2; exit 2; }
[[ $instance_id =~ ^i-[0-9a-f]{8,17}$ ]] || { echo 'Invalid EC2 instance ID.' >&2; exit 2; }
[[ $region =~ ^[a-z]{2}-[a-z]+-[0-9]+$ ]] || { echo 'Invalid AWS Region.' >&2; exit 2; }

payload=$(base64 -w0 scripts/deploy-image.sh)
remote_command="printf '%s' '$payload' | base64 -d | bash -s -- '$image_ref'"
parameters_file=$(mktemp)
trap 'rm -f "$parameters_file"' EXIT
jq -n --arg command "$remote_command" '{commands:[$command],executionTimeout:["600"]}' > "$parameters_file"

command_id=$(aws ssm send-command \
  --region "$region" \
  --document-name AWS-RunShellScript \
  --instance-ids "$instance_id" \
  --parameters "file://$parameters_file" \
  --timeout-seconds 600 \
  --comment 'Deploy verified portfolio image by digest' \
  --query 'Command.CommandId' --output text)
echo "SSM command: $command_id"

status=
for attempt in {1..120}; do
  status=$(aws ssm get-command-invocation \
    --region "$region" --command-id "$command_id" --instance-id "$instance_id" \
    --query Status --output text 2>/dev/null || true)
  case "$status" in
    Success|Failed|Cancelled|TimedOut|Undeliverable|Terminated) break ;;
  esac
  sleep 5
done

aws ssm get-command-invocation \
  --region "$region" --command-id "$command_id" --instance-id "$instance_id" \
  --query '{Status:Status,Details:StatusDetails,Output:StandardOutputContent,Errors:StandardErrorContent}' \
  --output json

if [[ $status != Success ]]; then
  echo "Deployment did not succeed: $status" >&2
  exit 1
fi

if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
  printf '### EC2 deployment\n\nImage: `%s`\n\nSSM command: `%s`\n\nStatus: `%s`\n' \
    "$image_ref" "$command_id" "$status" >> "$GITHUB_STEP_SUMMARY"
fi
