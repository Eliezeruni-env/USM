$ports = @(3000, 5173, 5174)
$connections = Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue

$connections |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object {
        Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
    }

# Asegurar que la API .NET (crud-onion) esté activa en puerto 5160 o 52510
$dotnetConn = Get-NetTCPConnection -LocalPort 5160, 52510 -State Listen -ErrorAction SilentlyContinue
if (-not $dotnetConn) {
    Write-Host "Iniciando .NET API (crud-onion) en http://localhost:5160..." -ForegroundColor Cyan
    Start-Process -FilePath "dotnet" -ArgumentList "run --project `"$PSScriptRoot\..\..\api\crud-onion\crud-onion.csproj`" --launch-profile http" -WindowStyle Minimized
}

npm run dev:all
