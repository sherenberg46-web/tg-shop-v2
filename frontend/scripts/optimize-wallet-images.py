"""Optimize wallet art in the build copy only; retain URLs and originals in git."""
from pathlib import Path
from PIL import Image, ImageOps

files = sorted(Path("public/images").glob("topup*.jpg"))
if not files:
    raise RuntimeError("No wallet artwork found")
before = after = optimized = skipped = 0
for file in files:
    old = file.stat().st_size
    before += old
    temp = file.with_suffix(".tmp.jpg")
    try:
        with Image.open(file) as source:
            image = ImageOps.exif_transpose(source)
            image.thumbnail((480, 720), Image.Resampling.LANCZOS)
            if "A" in image.getbands() or "transparency" in image.info:
                rgba = image.convert("RGBA")
                canvas = Image.new("RGB", rgba.size, "#10182b")
                canvas.paste(rgba, mask=rgba.getchannel("A"))
                image = canvas
            else:
                image = image.convert("RGB")
            image.save(temp, format="JPEG", quality=82, optimize=True, progressive=True)
        if temp.stat().st_size < old:
            temp.replace(file)
            optimized += 1
    except (OSError, ValueError) as exc:
        skipped += 1
        print(f"WARNING: kept original {file}: {exc}", flush=True)
    finally:
        temp.unlink(missing_ok=True)
    after += file.stat().st_size
print(f"Wallet artwork: {len(files)} files, {optimized} optimized, {skipped} skipped; {before} bytes -> {after} bytes", flush=True)
