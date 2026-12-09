#!/usr/bin/env bash
set -euo pipefail

SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONGOD="$SERVER_DIR/.local/mongodb/bin/mongod"
DATA_DIR="$SERVER_DIR/.local/mongodb-data"
LOG_FILE="$SERVER_DIR/.local/mongod.log"

if [[ ! -x "$MONGOD" ]]; then
  echo "Local MongoDB binary is missing. Install MongoDB Community Server, or set MONGO_URI in server/.env to a MongoDB Atlas URI."
  exit 1
fi

mkdir -p "$DATA_DIR"
"$MONGOD" --dbpath "$DATA_DIR" --bind_ip 127.0.0.1 --port 27017 --logpath "$LOG_FILE" --fork
