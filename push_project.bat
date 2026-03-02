@echo off
echo ========================================
echo   Pushing LeafLogics to GitHub
echo ========================================
echo.

cd /d "c:\Users\jayan\OneDrive\Desktop\leaflogics"

echo Current directory:
cd

echo.
echo Checking Git status...
git status

echo.
echo Adding all files...
git add .

echo.
echo Creating commit...
git commit -m "Add complete LeafLogics AI application with backend and frontend"

echo.
echo Setting up remote...
git remote remove origin 2>nul
git remote add origin https://github.com/jayanandhu/leflogics.git

echo.
echo Setting branch to main...
git branch -M main

echo.
echo Pushing to GitHub (this may take a moment)...
git push -f origin main

echo.
echo ========================================
echo   Done! Check: https://github.com/jayanandhu/leflogics
echo ========================================
echo.
pause
