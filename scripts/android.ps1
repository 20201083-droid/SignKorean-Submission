param([ValidateSet('build','run','open')][string]$Action = 'run')
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$sdkPath = Join-Path $env:USERPROFILE 'Android\Sdk'
if (-not (Test-Path "$sdkPath\platform-tools\adb.exe")) {
    throw 'Android SDK not found. Install it in Android Studio first.'
}
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$javaDirectory = Get-ChildItem "$projectRoot\.tools\java21" -Directory -ErrorAction SilentlyContinue |
    Where-Object { Test-Path "$($_.FullName)\bin\java.exe" } | Select-Object -First 1
if ($javaDirectory) { $env:JAVA_HOME = $javaDirectory.FullName }
if (-not $env:JAVA_HOME) { throw 'JDK 21 is required. Set JAVA_HOME to a JDK 21 installation.' }
& npm.cmd run android:sync
if ($LASTEXITCODE -ne 0) { throw 'Web bundle sync failed.' }
if ($Action -eq 'open') {
    & npx.cmd cap open android
    exit $LASTEXITCODE
}
Push-Location android
try {
    & .\gradlew.bat :app:assembleDebug --console=plain --no-daemon
    if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' }
} finally { Pop-Location }
$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
Write-Host "APK: $apkPath"
if ($Action -eq 'build') { exit 0 }
$adbPath = "$sdkPath\platform-tools\adb.exe"
$devices = & $adbPath devices
$readyDevices = @($devices | Where-Object { $_ -match '\tdevice$' })
$connectedDevices = @($devices | Where-Object { $_ -match '\t(device|offline|unauthorized)$' })
if ($connectedDevices.Count -gt 1) {
    throw 'Multiple devices connected. Use adb -s DEVICE_ID install -r APK_PATH to choose one.'
}
if ($devices -match '\tunauthorized$') {
    throw 'Allow USB debugging on the connected phone first.'
}
if ($readyDevices.Count -eq 0) {
    if ($connectedDevices.Count -eq 0) {
        $avds = @(& "$sdkPath\emulator\emulator.exe" -list-avds)
        if (-not ($avds -contains 'SignKorean_API36')) {
            throw 'Create SignKorean_API36 in Android Studio Device Manager, or connect an Android phone with USB debugging enabled.'
        }
        Start-Process -FilePath "$sdkPath\emulator\emulator.exe" -ArgumentList '-avd','SignKorean_API36','-memory','2048','-no-snapshot','-no-boot-anim'
    }
    & $adbPath wait-for-device
    $deadline = (Get-Date).AddMinutes(8)
    do {
        if ((Get-Date) -gt $deadline) { throw 'Emulator boot timed out.' }
        Start-Sleep -Seconds 2
        $booted = & $adbPath shell getprop sys.boot_completed
    } until (([string]$booted).Trim() -eq '1')
}
& $adbPath install -r $apkPath
if ($LASTEXITCODE -ne 0) { throw 'APK installation failed.' }
& $adbPath shell am start -n com.signkorean.app/.MainActivity
if ($LASTEXITCODE -ne 0) { throw 'App launch failed.' }
