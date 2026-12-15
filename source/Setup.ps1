param([switch]$Sdk,[switch]$PopFe)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
if($PopFe) {
    $engines=Join-Path $root 'engines'
    $target=Join-Path $engines 'pop-fe'
    if(Test-Path $target) { throw "pop-fe is already installed at $target" }
    New-Item -ItemType Directory -Force $engines | Out-Null
    $stamp=[Guid]::NewGuid().ToString('N')
    $zip=Join-Path $engines "$stamp.zip"
    $stage=Join-Path $engines $stamp
    $expected='ebf3f8b89686b313391d10df9933d15c4522d33f7b2554d67eb8145f4d956c1d'
    try {
        Invoke-WebRequest -UseBasicParsing 'https://github.com/sahlberg/pop-fe/releases/download/v1.33/pop-fe-ui.zip' -OutFile $zip
        if((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) { throw 'Unexpected download hash.' }
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $archive=[IO.Compression.ZipFile]::OpenRead($zip)
        try {
            $prefix=[IO.Path]::GetFullPath($stage).TrimEnd('\') + '\'
            foreach($entry in $archive.Entries) {
                if(!$entry.Name -or $entry.Name -eq "psxund.exe"){continue}
                $parts=$entry.FullName -split '[/\\]'
                if(($parts | Where-Object { $_ -eq '..' -or $_ -eq '.' -or $_ -eq '' })){throw 'Invalid archive path.'}
                $normalized=($parts | ForEach-Object { $_.TrimEnd(' ','.') }) -join '\'
                $path=[IO.Path]::GetFullPath([IO.Path]::Combine($stage,$normalized))
                if(!$path.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){throw 'Archive path escaped its destination.'}
                [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path)) | Out-Null
                if(![IO.File]::Exists($path)){[IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$path)}
            }
        } finally { $archive.Dispose() }
        if(!(Get-ChildItem -LiteralPath $stage -Recurse -Filter pop-fe.exe)) { throw 'No pop-fe CLI inside the release.' }
        [IO.Directory]::Move($stage,$target)
    } finally {
        if(Test-Path $zip){[IO.File]::Delete($zip)}
        if(Test-Path $stage){[IO.Directory]::Delete($stage,$true)}
    }
    exit
}
$installer=Join-Path $root 'dotnet-install.ps1'
try {
    Invoke-WebRequest -UseBasicParsing 'https://dot.net/v1/dotnet-install.ps1' -OutFile $installer
    $arguments=@('-Channel','10.0','-InstallDir',(Join-Path $root '.runtime'),'-NoPath')
    if(!$Sdk){$arguments+=@('-Runtime','windowsdesktop')}
    & powershell -NoProfile -ExecutionPolicy Bypass -File $installer @arguments
    if($LASTEXITCODE -ne 0){throw 'Microsoft .NET installation failed.'}
    if(!$Sdk){
        & powershell -NoProfile -ExecutionPolicy Bypass -File $installer -Channel 10.0 -Runtime aspnetcore -InstallDir (Join-Path $root '.runtime') -NoPath
        if($LASTEXITCODE -ne 0){throw 'Microsoft ASP.NET Core runtime installation failed.'}
    }
} finally {
    if(Test-Path $installer){[IO.File]::Delete($installer)}
}

