#!/usr/bin/env bash
set -Eeuo pipefail

image_ref=${1:-}
container_name=my-portfolio-app
managed_label=com.portfolio.managed-by
managed_value=ansible

if [[ ! $image_ref =~ ^ghcr\.io/mihntriet/portfolio@sha256:[0-9a-f]{64}$ ]]; then
  echo 'Expected an immutable ghcr.io/mihntriet/portfolio@sha256:<digest> image.' >&2
  exit 2
fi

if [[ $(uname -m) != x86_64 ]]; then
  echo 'The published image currently requires an x86-64 EC2 instance.' >&2
  exit 2
fi

docker info >/dev/null

probe() {
  local base_url=$1
  local attempt response pdf_file
  pdf_file=$(mktemp)
  for attempt in {1..10}; do
    if response=$(curl --fail --silent --show-error --max-time 5 "$base_url/") &&
      [[ $response == *'Doan Minh Triet'* ]] &&
      curl --fail --silent --show-error --max-time 5 --output "$pdf_file" "$base_url/Doan-Minh-Triet-CV.pdf" &&
      [[ $(head -c 5 "$pdf_file") == '%PDF-' ]]; then
      rm -f "$pdf_file"
      return 0
    fi
    sleep 2
  done
  rm -f "$pdf_file"
  return 1
}

previous_id=
previous_image=
previous_running=
if docker container inspect "$container_name" >/dev/null 2>&1; then
  previous_id=$(docker container inspect --format '{{.Id}}' "$container_name")
  owner=$(docker container inspect --format '{{index .Config.Labels "com.portfolio.managed-by"}}' "$container_name")
  if [[ $owner != "$managed_value" ]]; then
    echo "Refusing to replace a container not managed by this project: $container_name" >&2
    exit 2
  fi
  previous_image=$(docker container inspect --format '{{.Config.Image}}' "$container_name")
  previous_running=$(docker container inspect --format '{{.State.Running}}' "$container_name")
fi

if [[ $previous_image == "$image_ref" && $previous_running == true ]] && probe http://127.0.0.1:8080; then
  echo "Already serving $image_ref; changed=0"
  exit 0
fi

if ! docker image inspect "$image_ref" >/dev/null 2>&1; then
  docker pull "$image_ref"
fi

candidate_id=
cleanup() {
  if [[ -n $candidate_id ]]; then
    docker rm -f "$candidate_id" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

# Check the new image on an automatically assigned loopback port before cutover.
candidate_id=$(docker run --detach --rm --publish 127.0.0.1::80 "$image_ref")
candidate_binding=$(docker port "$candidate_id" 80/tcp | head -n 1)
candidate_port=${candidate_binding##*:}
if [[ ! $candidate_port =~ ^[0-9]+$ ]] || ! probe "http://127.0.0.1:$candidate_port"; then
  echo 'Candidate image failed its local HTTP checks. The current site was not changed.' >&2
  exit 1
fi
docker rm -f "$candidate_id" >/dev/null
candidate_id=

# A manual Ansible run may have changed the container while the candidate ran.
if [[ -n $previous_id ]]; then
  current_id=$(docker container inspect --format '{{.Id}}' "$container_name" 2>/dev/null || true)
  if [[ $current_id != "$previous_id" ]]; then
    echo 'The current container changed during preflight; refusing to continue.' >&2
    exit 1
  fi
  docker rm -f "$container_name" >/dev/null
fi

restore_previous() {
  if docker container inspect "$container_name" >/dev/null 2>&1; then
    local current_owner
    current_owner=$(docker container inspect --format '{{index .Config.Labels "com.portfolio.managed-by"}}' "$container_name")
    if [[ $current_owner != "$managed_value" ]]; then
      echo 'A different container took the production name; refusing to remove it.' >&2
      return 1
    fi
    docker rm -f "$container_name" >/dev/null
  fi
  if [[ -z $previous_image ]]; then
    echo 'No previous container image is available to restore.' >&2
    return 1
  fi
  if ! docker image inspect "$previous_image" >/dev/null 2>&1; then
    echo "Previous image is missing locally: $previous_image" >&2
    return 1
  fi
  docker run --detach --name "$container_name" --restart unless-stopped \
    --publish 8080:80 --label "$managed_label=$managed_value" "$previous_image" >/dev/null
  probe http://127.0.0.1:8080
}

if ! docker run --detach --name "$container_name" --restart unless-stopped \
  --publish 8080:80 --label "$managed_label=$managed_value" "$image_ref" >/dev/null ||
  ! probe http://127.0.0.1:8080; then
  echo 'New release failed after cutover; restoring the previous image.' >&2
  if restore_previous; then
    echo "Restored $previous_image" >&2
  else
    echo 'Restoration failed; inspect the EC2 container and Docker logs.' >&2
  fi
  exit 1
fi

echo "Serving $image_ref; changed=1"
