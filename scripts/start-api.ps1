$projectPath = [System.IO.Path]::GetFullPath("$PSScriptRoot\..\..\api\crud-onion\crud-onion.csproj")
Write-Host "Starting dotnet API from $projectPath on http://localhost:5160 and http://localhost:52510..."
Start-Process -FilePath "dotnet" -ArgumentList "run --project `"$projectPath`" --urls `"http://localhost:5160;http://localhost:52510`"" -WindowStyle Minimized
