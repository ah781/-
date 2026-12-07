import io
import sys
import warnings
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 40_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)
width, height = map(int, sys.argv[1:3])
raw = sys.stdin.buffer.read(5 * 1024 * 1024 + 1)
if len(raw) > 5 * 1024 * 1024:
    raise ValueError("image too large")
with Image.open(io.BytesIO(raw)) as source:
    if source.format not in ("PNG", "JPEG", "WEBP"):
        raise ValueError("unsupported image")
    source = ImageOps.exif_transpose(source).convert("RGBA")
    source = ImageOps.contain(source, (width, height), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    canvas.alpha_composite(source, ((width - source.width) // 2, (height - source.height) // 2))
    canvas.save(sys.stdout.buffer, format="WEBP", quality=88, method=4)
