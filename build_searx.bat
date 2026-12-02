@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

title SEARX - APK & AAB Builder

echo ========================================================
echo          SEARX Android App - APK ^& AAB Builder
echo ========================================================
echo.

:: Locate Gradle command (prefer local gradlew.bat if present, else global gradle)
set "GRADLE_CMD="
if exist "gradlew.bat" (
    set "GRADLE_CMD=call gradlew.bat"
) else (
    where gradle >nul 2>&1
    if !errorlevel! equ 0 (
        set "GRADLE_CMD=gradle"
    )
)

if "%GRADLE_CMD%"=="" (
    echo [ERROR] Neither gradlew.bat nor 'gradle' was found in PATH.
    echo.
    echo Quick fix:
    echo   1. Open this folder in Android Studio once, OR
    echo   2. Install Gradle 9.3.1 and add its 'bin' folder to PATH.
    echo.
    pause
    exit /b 1
)

:: Ensure JAVA_HOME is available (fallback to Android Studio bundled JBR if unset)
if "%JAVA_HOME%"=="" (
    if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
        set "PATH=!JAVA_HOME!\bin;!PATH!"
    )
)

:: Restore debug.keystore from debug.keystore.base64 if missing
if not exist "debug.keystore" (
    if exist "debug.keystore.base64" (
        echo [INFO] Restoring debug.keystore from debug.keystore.base64...
        certutil -decode -f debug.keystore.base64 debug.keystore >nul 2>&1
    )
)

echo Select Build Mode:
echo   [1] Release Build (Signed .AAB for Google Play Store + .APK)
echo   [2] Debug Build   (Quick test .APK + .AAB, no keystore needed)
echo.
set /p "CHOICE=Enter 1 or 2 (default 1): "
if "%CHOICE%"=="" set "CHOICE=1"

if "%CHOICE%"=="2" goto :build_debug
if "%CHOICE%"=="1" goto :build_release
echo Invalid selection.
pause
exit /b 1

:build_debug
echo.
echo [1/2] Building Debug APK and AAB...
%GRADLE_CMD% :app:assembleDebug :app:bundleDebug
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Debug build failed. Check the Gradle output above.
    pause
    exit /b 1
)

if not exist "dist" mkdir "dist"
if exist "app\build\outputs\apk\debug\app-debug.apk" copy /Y "app\build\outputs\apk\debug\app-debug.apk" "dist\SEARX-debug.apk" >nul
if exist "app\build\outputs\bundle\debug\app-debug.aab" copy /Y "app\build\outputs\bundle\debug\app-debug.aab" "dist\SEARX-debug.aab" >nul

echo.
echo ========================================================
echo  SUCCESS! Debug files generated in the 'dist\' folder:
echo    - dist\SEARX-debug.apk
echo    - dist\SEARX-debug.aab
echo ========================================================
start "" explorer "%~dp0dist"
pause
exit /b 0

:build_release
set "KEYSTORE_PATH=%~dp0my-upload-key.jks"
if not exist "%KEYSTORE_PATH%" (
    echo.
    echo [INFO] Upload keystore 'my-upload-key.jks' not found.
    set /p "CREATE_KS=Create a new upload keystore now? (Y/N): "
    if /I "!CREATE_KS!"=="Y" (
        echo.
        echo Creating 'my-upload-key.jks' with alias 'upload'...
        echo IMPORTANT: Remember the password you enter and back up my-upload-key.jks safely!
        keytool -genkeypair -v -keystore "%KEYSTORE_PATH%" -keyalg RSA -keysize 2048 -validity 10000 -alias upload
        if !errorlevel! neq 0 (
            echo [ERROR] Failed to create keystore. Ensure Java JDK 'keytool' is in PATH.
            pause
            exit /b 1
        )
    ) else (
        echo [ERROR] Place your my-upload-key.jks in this folder and run again.
        pause
        exit /b 1
    )
)

echo.
set /p "STORE_PASSWORD=Enter Keystore Password: "
set /p "KEY_PASSWORD=Enter Key Password (press Enter if same as keystore): "
if "%KEY_PASSWORD%"=="" set "KEY_PASSWORD=%STORE_PASSWORD%"

echo.
echo [1/2] Building Release-Signed APK and AAB...
%GRADLE_CMD% :app:assembleRelease :app:bundleRelease
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Release build failed. Verify your keystore password and alias ('upload').
    pause
    exit /b 1
)

if not exist "dist" mkdir "dist"
if exist "app\build\outputs\apk\release\app-release.apk" copy /Y "app\build\outputs\apk\release\app-release.apk" "dist\SEARX-release.apk" >nul
if exist "app\build\outputs\bundle\release\app-release.aab" copy /Y "app\build\outputs\bundle\release\app-release.aab" "dist\SEARX-release.aab" >nul

echo.
echo ========================================================
echo  SUCCESS! Play Store files ready in the 'dist\' folder:
echo    - dist\SEARX-release.aab  (Upload this to Google Play Console)
echo    - dist\SEARX-release.apk  (For direct phone testing)
echo ========================================================
start "" explorer "%~dp0dist"
pause
exit /b 0
