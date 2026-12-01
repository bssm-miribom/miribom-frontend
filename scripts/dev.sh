#!/usr/bin/env bash
# 미리봄 개발 서버 한 번에 켜고 끄기
#   scripts/dev.sh up      백엔드(Docker: db·redis·backend) + 프론트(Expo 웹, 8081)
#   scripts/dev.sh down    둘 다 끄기
#   scripts/dev.sh status  상태 보기
# 필요: Docker Desktop 실행 중. 폴더 구조: 04_미리봄/{miribom-frontend,miribom-backend,miribom-ai}
set -euo pipefail

FRONT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="$(cd "$FRONT/.." && pwd)"
NET=miribom
PORT="${BACKEND_PORT:-8010}"   # 8000은 다른 프로그램이 쓰는 경우가 많아 피함
API="http://localhost:$PORT/api"
LOG="${TMPDIR:-/tmp}/miribom-expo.log"
PIDFILE="${TMPDIR:-/tmp}/miribom-expo.pid"

need_docker() { docker info >/dev/null 2>&1 || { echo "Docker Desktop을 먼저 실행해 주세요."; exit 1; }; }

up_backend() {
  need_docker
  docker network inspect "$NET" >/dev/null 2>&1 || docker network create "$NET" >/dev/null

  if ! docker image inspect miribom-backend >/dev/null 2>&1; then
    echo "백엔드 이미지를 만드는 중..."
    docker build -q -t miribom-backend -f "$ROOT/miribom-backend/Dockerfile" "$ROOT"
  fi

  run_once() { # 이름 / 나머지 docker run 인자
    local name=$1; shift
    if [ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null)" = "true" ]; then return; fi
    docker rm -f "$name" >/dev/null 2>&1 || true
    docker run -d --name "$name" --network "$NET" "$@" >/dev/null
  }

  run_once miribom-db --network-alias db \
    -e POSTGRES_USER=miribom -e POSTGRES_PASSWORD=miribom -e POSTGRES_DB=miribom postgres:16-alpine
  run_once miribom-redis --network-alias redis redis:7-alpine

  echo "DB 준비 기다리는 중..."
  until docker exec miribom-db pg_isready -U miribom >/dev/null 2>&1; do sleep 1; done

  run_once miribom-backend -p "$PORT":8000 \
    -e MIRIBOM_DEMO=true \
    -e CORS_ORIGINS=http://localhost:8081,http://localhost:19006 \
    -v "$ROOT/miribom-ai":/opt/miribom-ai \
    miribom-backend

  echo "백엔드 기다리는 중..."
  for _ in $(seq 1 60); do
    curl -sf "$API/health" >/dev/null 2>&1 && break
    sleep 1
  done
  curl -sf "$API/health" >/dev/null || { echo "백엔드가 안 떴어요: docker logs miribom-backend"; exit 1; }

  # 시연 데이터가 없으면 판정을 한 번 돌린다 (부산시 계정, 개발용 시연 비밀번호)
  local token
  token=$(curl -sf -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d '{"username":"busan","password":"miribom1234"}' | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
  if [ -n "$token" ]; then
    echo "데모 판정 실행 중..."
    curl -sf -X POST "$API/admin/run" -H "Authorization: Bearer $token" >/dev/null || echo "(판정 실행 실패, 이미 돌린 상태일 수 있어요)"
  fi
}

up_front() {
  if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then return; fi
  cd "$FRONT"
  [ -d node_modules ] || npm install
  EXPO_PUBLIC_API_URL="http://localhost:$PORT" nohup npx expo start --web --port 8081 --non-interactive >"$LOG" 2>&1 &
  echo $! >"$PIDFILE"
  echo "프론트 기다리는 중..."
  for _ in $(seq 1 60); do
    curl -sf http://localhost:8081 >/dev/null 2>&1 && return
    sleep 1
  done
  echo "프론트가 안 떴어요: $LOG"
  exit 1
}

down() {
  if [ -f "$PIDFILE" ]; then
    pkill -P "$(cat "$PIDFILE")" 2>/dev/null || true
    kill "$(cat "$PIDFILE")" 2>/dev/null || true
    rm -f "$PIDFILE"
  fi
  docker rm -f miribom-backend miribom-redis miribom-db >/dev/null 2>&1 || true
  echo "껐어요."
}

status() {
  curl -sf "$API/health" >/dev/null 2>&1 && echo "백엔드  켜짐  http://localhost:$PORT/docs" || echo "백엔드  꺼짐"
  curl -sf http://localhost:8081 >/dev/null 2>&1 && echo "프론트  켜짐  http://localhost:8081" || echo "프론트  꺼짐"
}

case "${1:-up}" in
  up)     up_backend; up_front; status
          echo "시민: http://localhost:8081   관리자: http://localhost:8081/admin/login (busan 또는 donggu)" ;;
  down)   down ;;
  status) status ;;
  *)      echo "사용법: $0 [up|down|status]"; exit 1 ;;
esac
