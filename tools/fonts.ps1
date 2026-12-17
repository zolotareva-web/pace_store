$ErrorActionPreference='Stop'
$ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36'
$css=''
foreach ($font in @('Unbounded:wght@600..800','Golos+Text:wght@400..700','IBM+Plex+Mono:wght@400;500')){
  $id=$font.Split(':')[0].ToLower().Replace('+','')
  Invoke-WebRequest "https://raw.githubusercontent.com/google/fonts/main/ofl/$id/OFL.txt" -OutFile "public/fonts/$id-OFL.txt"
  $value=(Invoke-WebRequest "https://fonts.googleapis.com/css2?family=$font&display=swap" -UserAgent $ua).Content
  $value | Set-Content "originals/$id.css"
  foreach($m in [regex]::Matches($value,'(?s)/\* (cyrillic|latin|latin-ext|cyrillic-ext) \*/\s*(@font-face\s*\{.+?\})')){
    $block=$m.Groups[2].Value
    $url=[regex]::Match($block,'https://fonts\.gstatic\.com/[^)]+').Value
    $weight=[regex]::Match($block,'font-weight: (\d+)').Groups[1].Value
    if(-not $url.EndsWith('.woff2')){throw 'Wrong format'}
    $file="$id-$weight-$($m.Groups[1].Value).woff2"
    Invoke-WebRequest $url -OutFile "public/fonts/$file"
    $css+=$block.Replace($url,"/fonts/$file")+"`n"
  }
}
$css | Set-Content -Encoding utf8NoBOM src/fonts.css
Get-ChildItem public/fonts | Select-Object Name,Length
