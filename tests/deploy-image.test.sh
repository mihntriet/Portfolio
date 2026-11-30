#!/usr/bin/env bash
set -Eeuo pipefail

test_root=$(mktemp -d)
trap 'rm -rf "$test_root"' EXIT
mkdir -p "$test_root/bin"
export TEST_STATE_DIR="$test_root/state"
new_image="ghcr.io/mihntriet/portfolio@sha256:$(printf 'a%.0s' {1..64})"
old_image="ghcr.io/mihntriet/portfolio@sha256:$(printf 'b%.0s' {1..64})"
export TEST_NEW_IMAGE="$new_image"
export PATH="$test_root/bin:$PATH"

cat > "$test_root/bin/docker" <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$TEST_STATE_DIR/docker.log"
case "$1" in
  info) exit 0 ;;
  container)
    [[ $2 == inspect ]] || exit 1
    [[ -f "$TEST_STATE_DIR/image" ]] || exit 1
    case "$*" in
      *'.Id'*) echo existing-id ;;
      *'com.portfolio.managed-by'*) echo ansible ;;
      *'.Config.Image'*) cat "$TEST_STATE_DIR/image" ;;
      *'.State.Running'*) echo true ;;
    esac ;;
  image) [[ $2 == inspect ]] ;;
  run)
    if [[ " $* " == *' --rm '* ]]; then
      echo candidate-id
    else
      echo "${@: -1}" > "$TEST_STATE_DIR/image"
      echo production-id
    fi ;;
  port) echo '127.0.0.1:49152' ;;
  rm)
    [[ $2 == -f ]] || exit 1
    if [[ "${@: -1}" == my-portfolio-app ]]; then
      rm -f "$TEST_STATE_DIR/image"
    fi ;;
  pull) exit 0 ;;
  *) echo "Unexpected docker call: $*" >&2; exit 1 ;;
esac
SH

cat > "$test_root/bin/curl" <<'SH'
#!/usr/bin/env bash
url="${@: -1}"
if [[ $url == *.pdf ]]; then
  for ((index = 1; index < $#; index++)); do
    if [[ ${!index} == --output ]]; then
      next_index=$((index + 1))
      if [[ ${TEST_SCENARIO:-} == missing_pdf && $url == *':49152/'* ]]; then
        echo '<html>SPA fallback</html>' > "${!next_index}"
      else
        printf '%%PDF-test\n' > "${!next_index}"
      fi
      break
    fi
  done
  exit 0
fi
if [[ ${TEST_SCENARIO:-} == candidate_failure && $url == *':49152/' ]]; then
  exit 22
fi
if [[ ${TEST_SCENARIO:-} == rollback && $url == *':8080/' ]] &&
  [[ $(cat "$TEST_STATE_DIR/image") == "$TEST_NEW_IMAGE" ]]; then
  exit 22
fi
echo 'Doan Minh Triet'
SH

cat > "$test_root/bin/sleep" <<'SH'
#!/usr/bin/env bash
exit 0
SH
chmod +x "$test_root/bin/docker" "$test_root/bin/curl" "$test_root/bin/sleep"

run_deploy() {
  set +e
  output=$(bash scripts/deploy-image.sh "$1" 2>&1)
  result=$?
  set -e
}

mkdir -p "$TEST_STATE_DIR"
run_deploy invalid-image
[[ $result -eq 2 ]] || { echo 'Invalid image was accepted.' >&2; exit 1; }
[[ ! -f "$TEST_STATE_DIR/docker.log" ]] || { echo 'Invalid image reached Docker.' >&2; exit 1; }

echo "$new_image" > "$TEST_STATE_DIR/image"
export TEST_SCENARIO=idempotent
run_deploy "$new_image"
[[ $result -eq 0 && $output == *'changed=0'* ]] || { echo 'Same digest was not idempotent.' >&2; exit 1; }
! grep -Eq '^(run|rm)' "$TEST_STATE_DIR/docker.log"

echo "$old_image" > "$TEST_STATE_DIR/image"
: > "$TEST_STATE_DIR/docker.log"
export TEST_SCENARIO=candidate_failure
run_deploy "$new_image"
[[ $result -eq 1 ]] || { echo 'Unhealthy candidate was accepted.' >&2; exit 1; }
[[ $(cat "$TEST_STATE_DIR/image") == "$old_image" ]] || { echo 'Candidate failure changed production.' >&2; exit 1; }
! grep -q '^rm -f my-portfolio-app' "$TEST_STATE_DIR/docker.log"

: > "$TEST_STATE_DIR/docker.log"
export TEST_SCENARIO=missing_pdf
run_deploy "$new_image"
[[ $result -eq 1 ]] || { echo 'Image without a PDF was accepted.' >&2; exit 1; }
[[ $(cat "$TEST_STATE_DIR/image") == "$old_image" ]] || { echo 'Missing PDF changed production.' >&2; exit 1; }

: > "$TEST_STATE_DIR/docker.log"
export TEST_SCENARIO=rollback
run_deploy "$new_image"
[[ $result -eq 1 && $output == *'Restored'* ]] || { echo 'Failed cutover did not report recovery.' >&2; exit 1; }
[[ $(cat "$TEST_STATE_DIR/image") == "$old_image" ]] || { echo 'Failed cutover did not restore old image.' >&2; exit 1; }

: > "$TEST_STATE_DIR/docker.log"
export TEST_SCENARIO=success
run_deploy "$new_image"
[[ $result -eq 0 && $output == *'changed=1'* ]] || { echo 'Healthy image was not deployed.' >&2; exit 1; }
[[ $(cat "$TEST_STATE_DIR/image") == "$new_image" ]] || { echo 'Healthy image did not become production.' >&2; exit 1; }

: > "$TEST_STATE_DIR/docker.log"
run_deploy "$new_image"
[[ $result -eq 0 && $output == *'changed=0'* ]] || { echo 'Successful release was not idempotent.' >&2; exit 1; }
! grep -Eq '^(run|rm)' "$TEST_STATE_DIR/docker.log"

echo 'Deployment safety checks passed.'
