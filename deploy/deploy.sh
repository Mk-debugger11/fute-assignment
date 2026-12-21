#!/bin/bash
# Usage: ./deploy/deploy.sh <server-ip>
# Builds on this machine and sends the images over SSH, so the server needs
# neither the source code nor access to GitHub. Needs an arm64 machine (Apple silicon).
set -euo pipefail
cd "$(dirname "$0")/.."
SSH=(-i "${SSH_KEY:-$HOME/.ssh/change-desk}" -o StrictHostKeyChecking=accept-new)
HOST="ec2-user@${1:?Usage: ./deploy/deploy.sh <server-ip>}"

docker build --target migrate -t change-desk-migrate .
docker build --target app -t change-desk-app .
docker save change-desk-migrate change-desk-app | gzip | ssh "${SSH[@]}" "$HOST" 'gunzip | docker load'

scp "${SSH[@]}" deploy/compose.yml deploy/Caddyfile "$HOST":
ssh "${SSH[@]}" "$HOST" 'docker compose up -d && docker compose restart caddy && docker image prune -f >/dev/null
  for i in $(seq 30); do
    docker compose exec -T app wget -qO- http://127.0.0.1:3000/api/health && exit 0
    sleep 2
  done
  docker compose logs --tail 50; exit 1'
