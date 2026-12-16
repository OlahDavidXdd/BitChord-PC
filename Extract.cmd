@echo off
cd /d "%~dp0"
copy /b /y BitChord-windows-x64.zip.00+BitChord-windows-x64.zip.01+BitChord-windows-x64.zip.02 BitChord-windows-x64.zip || goto failed
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $stream=[IO.File]::OpenRead('BitChord-windows-x64.zip'); try { $hash=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($stream)).Replace('-','') } finally { $stream.Dispose() }; if ($hash -ne '678df67e2298967d92c1cb7b27bf72b5fb59d99c456d4ff884c757714b42accd') {exit 1}" || goto failed
tar.exe -xf BitChord-windows-x64.zip || goto failed
echo Ready. Open BitChord.exe in this folder.
pause
exit /b 0
:failed
echo Extraction failed. Check that you extracted the entire download first.
pause
exit /b 1
