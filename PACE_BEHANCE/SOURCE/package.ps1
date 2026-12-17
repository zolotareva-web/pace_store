param([ValidatePattern('^[A-Za-z0-9_-]+$')][string]$Prefix='PACE_BEHANCE')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Root=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
if ((Split-Path -Path $Root -Leaf) -ne 'BEHANCE_EXPORT') {throw 'Expected BEHANCE_EXPORT/SOURCE'}
$PathBase=Split-Path -Path $Root -Parent
$Entries=@(Get-ChildItem -LiteralPath $Root -Force -Recurse -File | Sort-Object FullName | ForEach-Object {
 $rel=$_.FullName.Substring($Root.Length+1).Replace('\','/')
 if ($rel -notmatch '(^|/)(node_modules|\.git|\.env|\.cache|Thumbs.db|\.DS_Store)(/|$)' -and $rel -notmatch '^SOURCE/(review|film)/' -and $rel -match '^(START\.html$|UPLOAD_READY/|PREVIEW/|COVERS/|DOCUMENTATION/|SOURCE/|VIDEO/)') {
   [PSCustomObject]@{Name='BEHANCE_EXPORT/'+$rel; Path=$_.FullName; Light=($rel -notmatch '^(SOURCE|VIDEO)/')}
 }
})
$hash=[Security.Cryptography.SHA256]::Create()
$sha=@{}
foreach($row in $Entries) {
 $stream=[IO.File]::OpenRead($row.Path)
 try { $sha[$row.Name]=[BitConverter]::ToString($hash.ComputeHash($stream)) } finally {$stream.Dispose()}
}
foreach($short in @($true,$false)){
 $filename=if($short){"$($Prefix)_UPLOAD.zip"}else{"$($Prefix).zip"}
 $dst=Join-Path $PathBase $filename
 if(Test-Path -LiteralPath $dst){throw "Already exists $filename"}
 $chosen=@($Entries | Where-Object {($_.Light -or (-not $short))})
 $zip=[IO.Compression.ZipFile]::Open($dst,[IO.Compression.ZipArchiveMode]::Create)
 try{
 foreach($r in $chosen){
 $level=if($r.Path -match '\.(png|gif|jpg|webp|woff2|mp4)$'){[IO.Compression.CompressionLevel]::NoCompression}else{[IO.Compression.CompressionLevel]::Optimal}
 [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$r.Path,$r.Name,$level)
 }
 }finally{$zip.Dispose()}
 $zip=[IO.Compression.ZipFile]::OpenRead($dst)
 try{
 if($zip.Entries.Count -ne $chosen.Count){throw 'Unexpected entry count'}
 if(@($zip.Entries|Where-Object FullName -like 'BEHANCE_EXPORT/UPLOAD_READY/*').Count -ne 18){throw 'Expected 18 modules'}
 foreach($en in $zip.Entries){
 $stream=$en.Open()
 try{$result=[BitConverter]::ToString($hash.ComputeHash($stream))}finally{$stream.Dispose()}
 if($sha[$en.FullName] -ne $result){throw ('Hash mismatch '+$en.FullName)}
 }
 "$filename  $($chosen.Count) files  $((Get-Item -LiteralPath $dst).Length) bytes  all hashes match"
 }finally{$zip.Dispose()}
}
$hash.Dispose()
