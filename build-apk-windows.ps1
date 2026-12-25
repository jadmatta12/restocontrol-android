# Run from PowerShell with Android Studio SDK installed. Requires internet for first build.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$gradleVersion = '9.7.1'
$installDir = Join-Path $PSScriptRoot '.gradle-dist'
$gradleCmd = Join-Path $installDir "gradle-$gradleVersion\bin\gradle.bat"
if (!(Test-Path $gradleCmd)) {
  Write-Host "Downloading Gradle $gradleVersion (first build only)..."
  New-Item -ItemType Directory -Force -Path $installDir | Out-Null
  $zip = Join-Path $installDir 'gradle.zip'
  Invoke-WebRequest -Uri "https://services.gradle.org/distributions/gradle-$gradleVersion-bin.zip" -OutFile $zip
  Expand-Archive -Path $zip -DestinationPath $installDir -Force
  Remove-Item $zip
}
if (!$env:ANDROID_HOME -and !$env:ANDROID_SDK_ROOT) {
  $sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
  if (Test-Path $sdk) { $env:ANDROID_HOME = $sdk }
}
Write-Host 'Building RestoControl debug APK...'
& $gradleCmd --no-daemon assembleDebug
if ($LASTEXITCODE -ne 0) { throw 'APK build failed; read the Gradle error above.' }
Write-Host 'APK: app\build\outputs\apk\debug\app-debug.apk'
