$shell = New-Object -ComObject Shell.Application
$computer = $shell.Namespace(17) # ssfDRIVES
$realme = $null

foreach ($item in $computer.Items()) {
    if ($item.Name -like "*realme*") {
        $realme = $item
        break
    }
}

if ($realme) {
    $storage = $realme.GetFolder.Items() | Select-Object -First 1
    if ($storage) {
        $apkPath = (Resolve-Path "SmoothConvert.apk").Path
        Write-Output "Copying to root of Phone Storage ($($storage.Name))..."
        $storage.GetFolder.CopyHere($apkPath, 16)
        Start-Sleep -Seconds 5
        Write-Output "Copied successfully to root of phone storage!"
    }
}
