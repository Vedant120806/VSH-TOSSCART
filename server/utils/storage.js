const crypto = require('crypto');

/**
 * Persistent media storage abstraction.
 * - Production (Vercel): uploads to Vercel Blob (`BLOB_READ_WRITE_TOKEN`) or Cloudinary (`CLOUDINARY_*`)
 * - Local dev fallback: returns validated data URI (no local filesystem dependency on serverless).
 */
async function uploadImageDataUrl({ dataUrl, filename = 'upload.png', folder = 'vsh' }) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new Error('Invalid image payload. Expected base64 image data URI.');
  }

  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Unsupported image format. Use PNG, JPEG, WebP, or GIF.');
  }

  const mimeType = match[1];
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    throw new Error('Image exceeds 4 MB limit.');
  }

  const safeName = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

  // 1. Vercel Blob storage (if configured)
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const res = await fetch(`https://blob.vercel-storage.com/${safeName}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}`,
        'Content-Type': mimeType,
        'x-api-version': '7',
      },
      body: buffer,
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Vercel Blob upload failed: ${txt.slice(0, 200)}`);
    }
    const json = await res.json();
    return { url: json.url, provider: 'vercel-blob' };
  }

  // 2. Cloudinary storage (if configured)
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash('sha256').update(paramsToSign).digest('hex');

    const form = new FormData();
    form.append('file', dataUrl);
    form.append('api_key', process.env.CLOUDINARY_API_KEY);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: form }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Cloudinary upload failed: ${txt.slice(0, 200)}`);
    }
    const json = await res.json();
    return { url: json.secure_url, provider: 'cloudinary' };
  }

  // 3. Zero-filesystem fallback (works in both dev & serverless DB storage)
  if (buffer.length > 1.2 * 1024 * 1024) {
    throw new Error(
      'Image exceeds 1.2 MB for embedded storage. Configure BLOB_READ_WRITE_TOKEN or CLOUDINARY_* env vars for larger uploads, or paste an HTTPS image URL.'
    );
  }
  return { url: dataUrl, provider: 'inline-data-uri' };
}

module.exports = { uploadImageDataUrl };
