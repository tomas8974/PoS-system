#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================="
echo "  Centralized Sales System program"
echo "=========================================="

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

cleanup_ports() {
    echo "Cleaning up stuck ports..."

    # Kill processes on port 8080 (Backend)
    if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo "      Freeing port 8080..."
        lsof -Ti :8080 | xargs kill -9 2>/dev/null || true
        sleep 1
    fi

    # Kill processes on port 3000 (Frontend)
    if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo "      Freeing port 3000..."
        lsof -Ti :3000 | xargs kill -9 2>/dev/null || true
        sleep 1
    fi
}

trap cleanup SIGINT SIGTERM

# PREREQUISITES CHECK
echo ""
echo "[0/3] Checking prerequisites..."

# Check for Java
if ! command -v java &> /dev/null; then
    echo "ERROR: Java is not installed or not in PATH."
    echo "Please install Java 21 or higher from: https://adoptium.net/"
    exit 1
fi
JAVA_VERSION=$(java -version 2>&1 | head -n 1)
echo "      Java found: $JAVA_VERSION"

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed or not in PATH."
    echo "Please install Node.js 18 or higher from: https://nodejs.org/"
    exit 1
fi
NODE_VERSION=$(node --version)
echo "      Node.js found: $NODE_VERSION"

# Check for npm
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is not installed or not in PATH."
    echo "Please install Node.js which includes npm from: https://nodejs.org/"
    exit 1
fi
NPM_VERSION=$(npm --version)
echo "      npm found: $NPM_VERSION"

echo "      All prerequisites satisfied!"

# PORT CLEANUP
echo ""
echo "[1/4] Checking for stuck processes..."
cleanup_ports

# FRONTEND DEPENDENCIES
echo ""
echo "[2/4] Checking frontend dependencies..."
if [ ! -d "$SCRIPT_DIR/frontend/node_modules" ]; then
    echo "      Installing frontend dependencies..."
    cd "$SCRIPT_DIR/frontend"
    npm install
    echo "      Frontend dependencies installed!"
else
    echo "      Frontend dependencies already installed."
fi

# BACKEND
echo ""
echo "[3/4] Starting Backend (Spring Boot on port 8080)..."
cd "$SCRIPT_DIR/backend"
./mvnw spring-boot:run -q &
BACKEND_PID=$!
echo "      Waiting for backend to initialize..."
sleep 10

# FRONTEND
echo ""
echo "[4/4] Starting Frontend (Vite on port 3000)..."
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
echo "    Email: admin OR user OR employee"
echo "    Password: 123"
echo ""
echo "  Press Ctrl+C to stop all services"
echo "=========================================="

wait
