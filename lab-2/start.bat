@echo off
setlocal enabledelayedexpansion

echo ==========================================
echo   Centralized Sales System program
echo ==========================================

:: Get the directory where this script is located
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

:: Check for required tools
echo.
echo [0/3] Checking prerequisites...

:: Check for Java
where java >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Java is not installed or not in PATH.
    echo Please install Java 21 or higher from: https://adoptium.net/
    pause
    exit /b 1
)

:: Check Java version
for /f "tokens=3" %%g in ('java -version 2^>^&1 ^| findstr /i "version"') do (
    set JAVA_VERSION=%%g
)
echo       Java found: %JAVA_VERSION%

:: Check for Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH.
    echo Please install Node.js 18 or higher from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo       Node.js found: %NODE_VERSION%

:: Check for npm
where npm >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: npm is not installed or not in PATH.
    echo Please install Node.js which includes npm from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo       npm found: %NPM_VERSION%

echo       All prerequisites satisfied!

:: Install frontend dependencies if node_modules doesn't exist
echo.
echo [1/3] Checking frontend dependencies...
if not exist "%SCRIPT_DIR%\frontend\node_modules" (
    echo       Installing frontend dependencies...
    cd /d "%SCRIPT_DIR%\frontend"
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo ERROR: Failed to install frontend dependencies.
        pause
        exit /b 1
    )
    echo       Frontend dependencies installed!
) else (
    echo       Frontend dependencies already installed.
)

:: Start Backend
echo.
echo [2/3] Starting Backend (Spring Boot on port 8080)...
cd /d "%SCRIPT_DIR%\backend"
start "Backend - Spring Boot" cmd /c "mvnw.cmd spring-boot:run -q"
echo       Waiting for backend to initialize...
timeout /t 15 /nobreak >nul

:: Start Frontend
echo.
echo [3/3] Starting Frontend (Vite on port 3000)...
cd /d "%SCRIPT_DIR%\frontend"
start "Frontend - Vite" cmd /c "npm run dev"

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
echo   Close the Backend and Frontend windows to stop services
echo   Or press any key in this window to attempt cleanup...
echo ==========================================

pause >nul

:: Cleanup - attempt to kill processes
echo.
echo Attempting to stop services...
taskkill /FI "WINDOWTITLE eq Backend - Spring Boot*" /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Frontend - Vite*" /F >nul 2>nul
echo Services stopped.

endlocal
