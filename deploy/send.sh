#!/bin/bash
# Runs in GitHub Actions. Sends the config and on-server.sh to the server through
# AWS Systems Manager, so no SSH port has to be open to GitHub.
set -euo pipefail
cd "$(dirname "$0")"
bundle=$(tar -cz compose.yml Caddyfile on-server.sh | base64 -w0)

jq -n --arg run "set -e; cd /home/ec2-user; echo $bundle | base64 -d | tar -xz; bash on-server.sh $REGISTRY $TAG" \
  '{commands: [$run], executionTimeout: ["480"]}' > /tmp/parameters.json
id=$(aws ssm send-command --instance-ids "$INSTANCE_ID" --document-name AWS-RunShellScript \
  --parameters file:///tmp/parameters.json --query Command.CommandId --output text)

status=Pending
while [[ $status =~ ^(Pending|InProgress|Delayed)$ ]]; do
  sleep 5
  status=$(aws ssm get-command-invocation --command-id "$id" --instance-id "$INSTANCE_ID" --query Status --output text)
done
aws ssm get-command-invocation --command-id "$id" --instance-id "$INSTANCE_ID" \
  --query '[StandardOutputContent, StandardErrorContent]' --output text
echo "Deployment: $status"
[ "$status" = Success ]
