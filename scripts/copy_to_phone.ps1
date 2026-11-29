$shell = New-Object -ComObject Shell.Application
$computer = $shell.Namespace(17) # ssfDRIVES
$realme = $null

foreach ($item in $computer.Items()) {
    if ($item.Name -like "*realme*") {
        $realme = $item
        Write-Output "Found phone: $($item.Name)"
        break
    }
}

if (-not $realme) {
    Write-Output "No realme phone found under My Computer"
    exit 0
}

$storage = $realme.GetFolder.Items() | Select-Object -First 1
if (-not $storage) {
    Write-Output "Phone storage is locked or set to 'Charging only'."
    exit 0
}

Write-Output "Storage: $($storage.Name)"

$downloadFolder = $null
foreach ($f in $storage.GetFolder.Items()) {
    if ($f.Name -eq "Download") {
        $downloadFolder = $f.GetFolder
        break
    }
}

if ($downloadFolder) {
    $apkPath = (Resolve-Path "SmoothConvert.apk").Path
    Write-Output "Transferring SmoothConvert.apk over USB to phone..."
    $downloadFolder.CopyHere($apkPath, 16)
    Start-Sleep -Seconds 6

    $found = $false
    foreach ($c in $downloadFolder.Items()) {
        if ($c.Name -like "*SmoothConvert*") {
            Write-Output "VERIFIED: $($c.Name) is now on your phone!"
            $found = $true
            break
        }
    }
    if (-not $found) {
        Write-Output "Transfer initiated in background."
    }
}
