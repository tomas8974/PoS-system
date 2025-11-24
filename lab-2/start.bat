@echo off
setlocal enabledelayedexpansion

set "SCRIPT_DIR=%~dp0"

echo.
echo ==========================================
echo   Centralized Sales System program
echo ==========================================
echo.

REM PREREQUISITES CHECK
echo [0/4] Checking prerequisites...

REM Check for Java
java -version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Java is not installed or not in PATH.
    echo Please install Java 21 or higher from: https://adoptium.net/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('java -version 2^>^&1 ^| findstr /R "version"') do set JAVA_VERSION=%%i
echo       Java found: %JAVA_VERSION%

REM Check for Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH.
    echo Please install Node.js 18 or higher from: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo       Node.js found: %NODE_VERSION%

REM Check for npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm is not installed or not in PATH.
    echo Please install Node.js which includes npm from: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo       npm found: %NPM_VERSION%

echo       All prerequisites satisfied!

REM PORT CLEANUP
echo.
echo [1/4] Checking for stuck processes...
echo       Freeing port 8080...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 1 /nobreak >nul 2>&1

echo       Freeing port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 1 /nobreak >nul 2>&1

REM FRONTEND DEPENDENCIES
echo.
echo [2/4] Checking frontend dependencies...
if not exist "%SCRIPT_DIR%frontend\node_modules" (
    echo       Installing frontend dependencies...
    cd /d "%SCRIPT_DIR%frontend"
    call npm install
    echo       Frontend dependencies installed!
) else (
    echo       Frontend dependencies already installed.
)

REM BACKEND
echo.
echo [3/4] Starting Backend (Spring Boot on port 8080)...
cd /d "%SCRIPT_DIR%backend"
start "" cmd /c "mvnw spring-boot:run -q"
timeout /t 10 /nobreak >nul 2>&1

REM FRONTEND
echo.
echo [4/4] Starting Frontend (Vite on port 3000)...
cd /d "%SCRIPT_DIR%frontend"
start "" npm run dev

echo.
echo ==========================================
echo   Services Running:
echo   - Backend:  http://localhost:8080
echo   - Frontend: http://localhost:3000
echo   - H2 Console: http://localhost:8080/h2-console
echo.
echo   Default Login:
echo     Email: admin OR user OR employee
echo     Password: 123
echo.
echo   Close this window to stop all services
echo ==========================================
echo.

REM Keep the batch script running
pause
