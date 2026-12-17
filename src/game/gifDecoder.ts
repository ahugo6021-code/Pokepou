export interface DecodedGifFrame {
  canvas: HTMLCanvasElement;
  delayMs: number;
}

export interface DecodedGif {
  width: number;
  height: number;
  frames: DecodedGifFrame[];
  totalDurationMs: number;
}

type ImageDecoderCtor = new (init: { data: ArrayBuffer | ArrayBufferView; type: string }) => {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode: (opts: { frameIndex: number }) => Promise<{
    image: CanvasImageSource & {
      displayWidth?: number;
      displayHeight?: number;
      codedWidth?: number;
      codedHeight?: number;
      duration?: number | null;
      close?: () => void;
    };
  }>;
  close?: () => void;
};

async function decodeWithImageDecoder(bytes: Uint8Array): Promise<DecodedGif | null> {
  const Ctor = (globalThis as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
  if (!Ctor) return null;

  try {
    const decoder = new Ctor({ data: bytes, type: 'image/gif' });
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack?.frameCount ?? 0;
    if (count <= 0) {
      decoder.close?.();
      return null;
    }

    const frames: DecodedGifFrame[] = [];
    let width = 0;
    let height = 0;
    let totalDurationMs = 0;

    // Cap at 32 frames (stride-sampled) to keep GPU texture memory & decode time lightweight
    const maxFrames = 32;
    const stride = count > maxFrames ? Math.ceil(count / maxFrames) : 1;
    for (let i = 0; i < count && frames.length < maxFrames; i += stride) {
      const { image } = await decoder.decode({ frameIndex: i });
      const w = image.displayWidth || image.codedWidth || 0;
      const h = image.displayHeight || image.codedHeight || 0;
      if (w <= 0 || h <= 0) {
        image.close?.();
        continue;
      }
      if (!width) {
        width = w;
        height = h;
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const cctx = c.getContext('2d');
      if (cctx) {
        cctx.imageSmoothingEnabled = false;
        cctx.drawImage(image, 0, 0);
      }
      // ImageDecoder duration is in microseconds
      const rawMs = typeof image.duration === 'number' && image.duration > 0 ? image.duration / 1000 : 50;
      const delayMs = Math.max(25, Math.min(450, rawMs * stride));
      image.close?.();
      frames.push({ canvas: c, delayMs });
      totalDurationMs += delayMs;
    }

    decoder.close?.();
    if (frames.length === 0 || width === 0 || height === 0) return null;
    return { width, height, frames, totalDurationMs };
  } catch {
    return null;
  }
}

function lzwDecode(minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let codeMask = (1 << codeSize) - 1;
  let nextCode = eoiCode + 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);
  for (let i = 0; i < clearCode; i++) {
    prefix[i] = -1;
    suffix[i] = i;
  }

  const out = new Uint8Array(pixelCount);
  let outPos = 0;
  let bitPos = 0;
  let prevCode = -1;
  let firstChar = 0;

  const readCode = (): number => {
    let code = 0;
    let bitsRead = 0;
    while (bitsRead < codeSize) {
      const byteIdx = bitPos >> 3;
      if (byteIdx >= data.length) return eoiCode;
      const bitOffset = bitPos & 7;
      const take = Math.min(codeSize - bitsRead, 8 - bitOffset);
      const chunk = (data[byteIdx] >> bitOffset) & ((1 << take) - 1);
      code |= chunk << bitsRead;
      bitPos += take;
      bitsRead += take;
    }
    return code & codeMask;
  };

  while (outPos < pixelCount) {
    const code = readCode();
    if (code === eoiCode) break;
    if (code === clearCode) {
      codeSize = minCodeSize + 1;
      codeMask = (1 << codeSize) - 1;
      nextCode = eoiCode + 1;
      prevCode = -1;
      continue;
    }

    let inCode = code;
    let stackPos = 0;

    if (code >= nextCode) {
      if (prevCode === -1) break;
      stack[stackPos++] = firstChar;
      inCode = prevCode;
    }

    while (inCode >= clearCode && stackPos < 4095) {
      stack[stackPos++] = suffix[inCode];
      inCode = prefix[inCode];
      if (inCode < 0) break;
    }
    if (inCode < 0) break;

    firstChar = suffix[inCode];
    stack[stackPos++] = firstChar;

    for (let i = stackPos - 1; i >= 0 && outPos < pixelCount; i--) {
      out[outPos++] = stack[i];
    }

    if (prevCode !== -1 && nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return out;
}

function decodeGifPureTs(bytes: Uint8Array): DecodedGif | null {
  if (bytes.length < 14) return null;
  // GIF87a or GIF89a header
  if (bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) return null;

  let pos = 6;
  const width = bytes[pos] | (bytes[pos + 1] << 8);
  const height = bytes[pos + 2] | (bytes[pos + 3] << 8);
  const packed = bytes[pos + 4];
  pos += 7; // logical screen descriptor

  if (width <= 0 || height <= 0 || width > 1024 || height > 1024) return null;

  const hasGct = (packed & 0x80) !== 0;
  const gctSize = hasGct ? 1 << ((packed & 0x07) + 1) : 0;
  let gct: Uint8Array | null = null;
  if (hasGct) {
    gct = bytes.subarray(pos, pos + gctSize * 3);
    pos += gctSize * 3;
  }

  const readSubBlocks = (): Uint8Array => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (pos < bytes.length) {
      const len = bytes[pos++];
      if (len === 0) break;
      const chunk = bytes.subarray(pos, Math.min(bytes.length, pos + len));
      chunks.push(chunk);
      total += chunk.length;
      pos += len;
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const ch of chunks) {
      merged.set(ch, offset);
      offset += ch.length;
    }
    return merged;
  };

  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const len = bytes[pos++];
      if (len === 0) break;
      pos += len;
    }
  };

  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext('2d', { willReadFrequently: true });
  if (!compCtx) return null;

  const frames: DecodedGifFrame[] = [];
  let totalDurationMs = 0;

  let disposal = 0;
  let delayMs = 60;
  let transparentIdx = -1;

  while (pos < bytes.length && frames.length < 36) {
    const sep = bytes[pos++];
    if (sep === 0x3b) break; // Trailer

    if (sep === 0x21) {
      // Extension block
      const label = bytes[pos++];
      if (label === 0xf9 && pos + 5 <= bytes.length) {
        const blockSize = bytes[pos++];
        if (blockSize === 4) {
          const gcePacked = bytes[pos];
          disposal = (gcePacked >> 2) & 0x07;
          const hasTrans = (gcePacked & 0x01) !== 0;
          const rawDelay = (bytes[pos + 1] | (bytes[pos + 2] << 8)) * 10;
          delayMs = Math.max(25, Math.min(400, rawDelay || 60));
          transparentIdx = hasTrans ? bytes[pos + 3] : -1;
          pos += 4;
          if (bytes[pos] === 0) pos++;
        } else {
          pos += blockSize;
          skipSubBlocks();
        }
      } else {
        skipSubBlocks();
      }
      continue;
    }

    if (sep === 0x2c && pos + 9 <= bytes.length) {
      const fx = bytes[pos] | (bytes[pos + 1] << 8);
      const fy = bytes[pos + 2] | (bytes[pos + 3] << 8);
      const fw = bytes[pos + 4] | (bytes[pos + 5] << 8);
      const fh = bytes[pos + 6] | (bytes[pos + 7] << 8);
      const imgPacked = bytes[pos + 8];
      pos += 9;

      const hasLct = (imgPacked & 0x80) !== 0;
      const interlaced = (imgPacked & 0x40) !== 0;
      let colorTable = gct;
      if (hasLct) {
        const lctSize = 1 << ((imgPacked & 0x07) + 1);
        colorTable = bytes.subarray(pos, pos + lctSize * 3);
        pos += lctSize * 3;
      }

      const minCodeSize = bytes[pos++];
      const lzwData = readSubBlocks();
      if (!colorTable || fw <= 0 || fh <= 0) {
        disposal = 0;
        delayMs = 60;
        transparentIdx = -1;
        continue;
      }

      const prevBackup =
        disposal === 3 ? compCtx.getImageData(0, 0, width, height) : null;

      const indices = lzwDecode(minCodeSize, lzwData, fw * fh);
      const frameImg = compCtx.getImageData(fx, fy, fw, fh);
      const fd = frameImg.data;

      const writeRow = (srcRow: number, dstRow: number) => {
        for (let x = 0; x < fw; x++) {
          const ci = indices[srcRow * fw + x];
          if (ci === transparentIdx) continue;
          const di = (dstRow * fw + x) * 4;
          const cOff = ci * 3;
          fd[di] = colorTable![cOff] || 0;
          fd[di + 1] = colorTable![cOff + 1] || 0;
          fd[di + 2] = colorTable![cOff + 2] || 0;
          fd[di + 3] = 255;
        }
      };

      if (!interlaced) {
        for (let y = 0; y < fh; y++) writeRow(y, y);
      } else {
        const starts = [0, 4, 2, 1];
        const steps = [8, 8, 4, 2];
        let srcY = 0;
        for (let pass = 0; pass < 4; pass++) {
          for (let y = starts[pass]; y < fh; y += steps[pass]) {
            if (srcY < fh) writeRow(srcY++, y);
          }
        }
      }

      compCtx.putImageData(frameImg, fx, fy);

      const snap = document.createElement('canvas');
      snap.width = width;
      snap.height = height;
      const sctx = snap.getContext('2d');
      if (sctx) {
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(compCanvas, 0, 0);
      }
      frames.push({ canvas: snap, delayMs });
      totalDurationMs += delayMs;

      if (disposal === 2) {
        compCtx.clearRect(fx, fy, fw, fh);
      } else if (disposal === 3 && prevBackup) {
        compCtx.putImageData(prevBackup, 0, 0);
      }

      disposal = 0;
      delayMs = 60;
      transparentIdx = -1;
    } else {
      break;
    }
  }

  if (frames.length === 0) return null;
  return { width, height, frames, totalDurationMs };
}

export async function fetchDecodedGif(url: string): Promise<DecodedGif | null> {
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'default' });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const nativeDecoded = await decodeWithImageDecoder(bytes);
    if (nativeDecoded && nativeDecoded.frames.length > 0) return nativeDecoded;
    return decodeGifPureTs(bytes);
  } catch {
    return null;
  }
}

export function sampleGifFrame(gif: DecodedGif, timeSec: number, speedMult = 1): HTMLCanvasElement {
  if (gif.frames.length === 1 || gif.totalDurationMs <= 0) {
    return gif.frames[0].canvas;
  }
  const tMs = ((timeSec * 1000 * speedMult) % gif.totalDurationMs + gif.totalDurationMs) % gif.totalDurationMs;
  let acc = 0;
  for (let i = 0; i < gif.frames.length; i++) {
    acc += gif.frames[i].delayMs;
    if (tMs < acc) return gif.frames[i].canvas;
  }
  return gif.frames[gif.frames.length - 1].canvas;
}
