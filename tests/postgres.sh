#!/bin/sh
set -eu

# keep integration tests separate from the compose database
db=$(docker run --rm -d -p 127.0.0.1::5432 -e POSTGRES_PASSWORD=test -e POSTGRES_DB=wallet_test postgres:19)
trap 'docker stop "$db" >/dev/null' EXIT
address=$(docker port "$db" 5432/tcp)
export TEST_DATABASE_URL="postgresql://postgres:test@$address/wallet_test"

attempt=0
until docker exec "$db" pg_isready -q -h 127.0.0.1 -U postgres -d wallet_test; do
  attempt=$((attempt + 1))
  [ "$attempt" -lt 60 ] || exit 1
  sleep 1
done
DATABASE_URL="$TEST_DATABASE_URL" npx prisma migrate deploy
npm test -- --runInBand "$@"
