$shell = New-Object -ComObject Shell.Application
$computer = $shell.Namespace(17)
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
        foreach ($f in $storage.GetFolder.Items()) {
            if ($f.Name -eq "Download") {
                foreach ($child in $f.GetFolder.Items()) {
                    if ($child.Name -like "*SmoothConvert*") {
                        Write-Output "VERIFIED_ON_PHONE: $($child.Name)"
                        exit 0
                    }
                }
            }
        }
    }
}
Write-Output "NOT_FOUND"
