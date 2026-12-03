function jpegSize (bytes: Uint8Array, view: DataView) {
  for (let offset = 2; offset < bytes.length;) {
    if (bytes[offset++] !== 0xff) return;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || offset + 2 > bytes.length) return;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 8) return;
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) };
    }
    offset += length;
  }
}

export async function validateScreenshot (file: Blob) {
  if (!file.size || file.size > 8 * 1024 * 1024) throw new Error('Invalid image size');
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const png = bytes.length >= 33
    && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)
    && view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452;
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const size = png ? { width: view.getUint32(16), height: view.getUint32(20) }
    : jpeg ? jpegSize(bytes, view) : undefined;
  if (!size || !size.width || !size.height || size.width > 8192 || size.height > 8192
    || size.width * size.height > 32_000_000) throw new Error('Invalid image dimensions');

  const image = file.slice(0, file.size, png ? 'image/png' : 'image/jpeg');
  const bitmap = await createImageBitmap(image);
  try {
    if (bitmap.width > 8192 || bitmap.height > 8192 || bitmap.width * bitmap.height > 32_000_000) {
      throw new Error('Invalid image dimensions');
    }
  } finally {
    bitmap.close();
  }
  return { image, buffer };
}
