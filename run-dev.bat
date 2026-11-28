@echo off
title SmoothConvert Dev Server
cd /d "%~dp0"
echo ====================================================
echo Starting SmoothConvert Development Server...
echo ====================================================
node scripts/dev.js
pause
