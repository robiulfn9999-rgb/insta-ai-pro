@echo off
echo INSTA AI PRO Android build setup
echo 1. Install Android Studio and Android SDK first.
echo 2. Set public backend URL in public/config.js before building.
call npm install
if errorlevel 1 goto fail
if not exist android (
  call npx cap add android
  if errorlevel 1 goto fail
)
call npx cap sync android
if errorlevel 1 goto fail
call npx cap open android
echo In Android Studio: Build ^> Build Bundle(s) / APK(s) ^> Build APK(s)
echo APK will be generated inside android\app\build\outputs\apk\debug\
goto end
:fail
echo Build setup failed. Check Node.js, network, and Android Studio installation.
:end
pause
