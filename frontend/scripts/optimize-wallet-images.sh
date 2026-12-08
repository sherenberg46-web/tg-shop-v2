#!/bin/sh
# Build-time only: retain source images and existing product URLs.
set -eu
if command -v magick >/dev/null 2>&1; then image_tool=magick; else image_tool=convert; fi
before=0
after=0
count=0
for file in public/images/topup*.jpg; do
  [ -f "$file" ] || continue
  old=$(wc -c < "$file")
  "$image_tool" "$file" -auto-orient -resize '480x720>' -background '#10182b' -alpha remove -alpha off -strip -sampling-factor 4:2:0 -quality 82 "$file.tmp.jpg"
  new=$(wc -c < "$file.tmp.jpg")
  if [ "$new" -lt "$old" ]; then mv "$file.tmp.jpg" "$file"; else rm "$file.tmp.jpg"; new=$old; fi
  before=$((before + old))
  after=$((after + new))
  count=$((count + 1))
done
[ "$count" -gt 0 ]
echo "Wallet artwork: $count files, $before bytes -> $after bytes"
