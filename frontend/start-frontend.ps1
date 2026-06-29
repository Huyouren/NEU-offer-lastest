$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
& "C:\Program Files\nodejs\node.exe" ".\node_modules\@angular\cli\bin\ng.js" serve --host 127.0.0.1 --port 4200 --poll 1000 --prebundle=false
