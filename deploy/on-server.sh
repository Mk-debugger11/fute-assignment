#!/bin/bash
# Runs on the server: on-server.sh <registry> <tag>. Secrets stay in ~/.env there.
set -euo pipefail
cd /home/ec2-user
export HOME=/root REGISTRY=$1 TAG=$2

# Remember the images, so plain "docker compose" commands also work later.
umask 077
{ grep -vE '^(REGISTRY|TAG)=' .env; echo "REGISTRY=$REGISTRY"; echo "TAG=$TAG"; } > .env.new
chown ec2-user: .env.new && mv .env.new .env

aws ecr get-login-password --region ap-south-1 | docker login -u AWS --password-stdin "$REGISTRY" 2>/dev/null
docker compose pull -q
docker compose up -d --quiet-pull 2>&1 | tail -5
docker compose restart caddy 2>/dev/null
docker image prune -af > /dev/null

for _ in $(seq 30); do
  docker compose exec -T app wget -qO- http://127.0.0.1:3000/api/health && exit 0
  sleep 2
done
docker compose logs --tail 40
exit 1
