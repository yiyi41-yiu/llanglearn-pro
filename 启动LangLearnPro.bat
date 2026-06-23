@echo off
chcp 65001 >nul
title LangLearn Pro - 启动中...

cd /d "%~dp0"

echo.
echo ╔══════════════════════════════════════════════════╗
echo ║       LangLearn Pro 智能语言学习平台           ║
echo ║          自动启动所有服务...                    ║
echo ╚══════════════════════════════════════════════════╝
echo.

:: ── 1. Start LibreTranslate ──
echo [1/3] 启动 LibreTranslate 翻译引擎...
set LT_PATH=C:\Users\yiu\AppData\Local\Python\pythoncore-3.14-64\Scripts\libretranslate.exe
set LT_PORT=5000

:: Check if already running
curl -s http://127.0.0.1:%LT_PORT%/languages >nul 2>&1
if %errorlevel% equ 0 (
    echo LibreTranslate 已在运行 ✓
) else (
    if exist "%LT_PATH%" (
        start "LibreTranslate" /MIN "%LT_PATH%" --port %LT_PORT% --host 127.0.0.1
        echo LibreTranslate 正在启动...

        :: Wait for it to be ready
        set /a COUNT=0
        :wait_lt
        timeout /t 2 /nobreak >nul
        curl -s http://127.0.0.1:%LT_PORT%/languages >nul 2>&1
        if %errorlevel% neq 0 (
            set /a COUNT+=1
            if !COUNT! lss 15 goto wait_lt
            echo ⚠ LibreTranslate 启动超时，翻译将使用备用镜像
        ) else (
            echo LibreTranslate 已就绪 ✓
        )
    ) else (
        echo ⚠ 未找到 LibreTranslate，翻译将使用备用镜像
    )
)

echo.
:: ── 2. Check dependencies ──
echo [2/3] 检查依赖...
if not exist "node_modules\" (
    echo 正在安装依赖...
    call npm install
    echo 依赖安装完成！
) else (
    echo 依赖已就绪 ✓
)

echo.
:: ── 3. Start Next.js ──
echo [3/3] 启动 Next.js 开发服务器...
echo.
echo ╔══════════════════════════════════════════════════╗
echo ║  前端地址: http://localhost:3000                ║
echo ║  翻译引擎: http://127.0.0.1:5000               ║
echo ║  按 Ctrl+C 停止所有服务                        ║
echo ╚══════════════════════════════════════════════════╝
echo.

start http://localhost:3000
npx next dev --port 3000

:: Cleanup on exit
taskkill /FI "WINDOWTITLE eq LibreTranslate" /F >nul 2>&1
pause
