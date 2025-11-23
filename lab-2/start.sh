#!/bin/bash

# ChillBill - Start Backend and Frontend
# Usage: ./start.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================="
echo "  ChillBill POS System Launcher"
echo "=========================================="

# Function to cleanup background processes on exit
cleanup() {
    echo ""
    echo "Shutting down services..."
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null || true
    fi
    echo "Services stopped."
    exit 0
}

trap cleanup SIGINT SIGTERM

# Start Backend
echo ""
echo "[1/2] Starting Backend (Spring Boot on port 8080)..."
cd "$SCRIPT_DIR/backend"
./mvnw spring-boot:run -q &
BACKEND_PID=$!

# Wait for backend to start
echo "      Waiting for backend to initialize..."
sleep 10

# Start Frontend
echo ""
echo "[2/2] Starting Frontend (Vite on port 3000)..."
cd "$SCRIPT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=========================================="
echo "  Services Running:"
echo "  - Backend:  http://localhost:8080"
echo "  - Frontend: http://localhost:3000"
echo "  - H2 Console: http://localhost:8080/h2-console"
echo ""
echo "  Default Login:"
echo "    Email: admin"
echo "    Password: 123"
echo ""
echo "  Press Ctrl+C to stop all services"
echo "=========================================="

# Wait for any process to exit
wait
