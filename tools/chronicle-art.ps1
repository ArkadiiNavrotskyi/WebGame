# Нарезка картинок «Летописи на двоих» из картинки/летопись в art/chronicle
Add-Type -AssemblyName System.Drawing
$src = Join-Path $PSScriptRoot '..\картинки\летопись'
$dst = Join-Path $PSScriptRoot '..\art\chronicle'
foreach ($d in 'places','faces','icons') { New-Item -ItemType Directory -Force (Join-Path $dst $d) | Out-Null }
$jpg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | ? { $_.MimeType -eq 'image/jpeg' }
function Save-Jpg($bmp, $path, $q = 80) { $p = New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$q); $bmp.Save($path, $jpg, $p) }
function Open($name) { [System.Drawing.Image]::FromFile((Get-ChildItem $src -File | ? { $_.Name -like "$name*" } | Select -First 1).FullName) }
function G($b) { $g = [System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'; $g }

# места 4:5
$places = @{ cave='Dragehule'; bridge='Eventyrbro'; harbor='Eventyrhavn'; dungeon='Håndmalt fangehull'; balcony='Kongelig balkong'; tavern='Koselig'; throne='Middelalderens'; market='Middelalderlig'; chapel='Månebelyst'; tower='Måneskinn'; garden='Romantisk'; forest='Solbelyst' }
foreach ($k in $places.Keys) { $im = Open $places[$k]; $b = New-Object System.Drawing.Bitmap 560, 700; $g = G $b; $g.DrawImage($im, 0, 0, 560, 700); Save-Jpg $b (Join-Path $dst "places\$k.jpg") 78; $g.Dispose(); $b.Dispose(); $im.Dispose() }
$im = Open 'Fortryllet'; $b = New-Object System.Drawing.Bitmap 1000, 563; $g = G $b; $g.DrawImage($im, 0, 0, 1000, 563); Save-Jpg $b (Join-Path $dst 'cover.jpg') 80; $g.Dispose(); $b.Dispose(); $im.Dispose()

# лица: квадрат 280 на пергаменте, по низу
$bg = [System.Drawing.Color]::FromArgb(241, 226, 194)
function Face($im, $x, $y, $w, $h, $out) {
  $S = 280; $b = New-Object System.Drawing.Bitmap $S, $S; $g = G $b; $g.Clear($bg)
  $k = [math]::Min($S / $w, $S / $h); $dw = $w * $k; $dh = $h * $k
  $g.DrawImage($im, (New-Object System.Drawing.RectangleF ((($S - $dw) / 2), ($S - $dh), $dw, $dh)), (New-Object System.Drawing.RectangleF $x, $y, $w, $h), 'Pixel')
  Save-Jpg $b (Join-Path $dst "faces\$out.jpg") 82; $g.Dispose(); $b.Dispose()
}
$atlas = Open 'Eventyrfiguratlas'
$cuts = @{ prince=@(10,15,280,290); princess=@(300,15,240,290); king=@(535,15,345,290); queen=@(885,15,250,290); mage=@(1135,15,310,290); witch=@(1450,15,315,290); knight=@(5,310,315,280); thief=@(850,310,270,280); dragon=@(1495,605,250,250); dog=@(845,605,190,250); cat=@(1050,605,215,250) }
foreach ($k in $cuts.Keys) { $c = $cuts[$k]; Face $atlas $c[0] $c[1] $c[2] $c[3] $k }
$atlas.Dispose()
# эмоции листом: король, королева / маг, ведьма / рыцарь, вор
$sheet = Open 'Karakterportretter'
$groups = @(@('king', 12, 50, 280), @('queen', 777, 50, 280), @('mage', 12, 385, 255), @('witch', 777, 385, 255), @('knight', 12, 700, 315), @('thief', 777, 700, 315))
foreach ($gr in $groups) { $mood = 'joy', 'angry', 'sad'; for ($i = 0; $i -lt 3; $i++) { Face $sheet ($gr[1] + $i * 248) $gr[2] 245 $gr[3] "$($gr[0])-$($mood[$i])" } }
$sheet.Dispose()
# эмоции отдельными файлами (прозрачные) — поверх листовых
$one = @{ 'prince-joy'='Smilende prins'; 'prince-angry'='Sint prins'; 'prince-sad'='Sørgmodig prins'; 'princess-joy'='Latterlig prinsesse'; 'princess-angry'='Rødhåret'; 'princess-sad'='Sorgfull prinsesse'; 'queen-joy'='Dronningen'; 'queen-angry'='Sint dronning'; 'queen-sad'='Sørgmodig dronning'; 'king-sad'='Melankolsk'; 'king-angry'='Sint kong'; 'king-joy'='Latterlig kongelig' }
foreach ($k in $one.Keys) { $im = Open $one[$k]; Face $im 0 0 $im.Width $im.Height $k; $im.Dispose() }

# значки: два листа 4×4, круг с прозрачным краем, 128 px
$names1 = 'love','heartbreak','dagger','swords','crown','skull','tear','joy','anger','handshake','chains','freedom','ring','gold','potion','eye'
$names2 = 'mask','scroll','key','torch','feather','shield','hourglass','star','moon','fire','apple','book','lute','blood','blank','check'
foreach ($pair in @(@('Fantasy-RPG', $names1), @('Håndmalte fantasyemblemer', $names2))) {
  $im = Open $pair[0]; $c = $im.Width / 4
  for ($i = 0; $i -lt 16; $i++) {
    $S = 128; $b = New-Object System.Drawing.Bitmap $S, $S; $g = G $b; $g.Clear([System.Drawing.Color]::Transparent)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath; $path.AddEllipse(1, 1, $S - 2, $S - 2); $g.SetClip($path)
    $in = $c * 0.06
    $g.DrawImage($im, (New-Object System.Drawing.RectangleF 0, 0, $S, $S), (New-Object System.Drawing.RectangleF (($i % 4) * $c + $in), ([math]::Floor($i / 4) * $c + $in), ($c - 2 * $in), ($c - 2 * $in)), 'Pixel')
    $b.Save((Join-Path $dst "icons\$($pair[1][$i]).png"), [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $b.Dispose()
  }
  $im.Dispose()
}
'ok'
