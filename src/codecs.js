import decodeJpeg, { init as initJpegWasm } from "@jsquash/jpeg/decode";
import decodePng, { init as initPngWasm } from "@jsquash/png/decode";
import encodeWebp, { init as initWebpWasm } from "@jsquash/webp/encode";
import { simd } from "wasm-feature-detect";

import JPEG_DEC_WASM from "../node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm";
import PNG_DEC_WASM from "../node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm";
import WEBP_ENC_WASM from "../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm";
import WEBP_ENC_SIMD_WASM from "../node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm";

const SUPPORTED_CONTENT_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
let initPromise;

async function initializeCodecs() {
  await initJpegWasm(JPEG_DEC_WASM);
  await initPngWasm(PNG_DEC_WASM);
  const webpEncoderWasm = (await simd()) ? WEBP_ENC_SIMD_WASM : WEBP_ENC_WASM;
  await initWebpWasm(webpEncoderWasm);
}

async function ensureCodecsInitialized() {
  if (!initPromise) {
    initPromise = initializeCodecs().catch((error) => {
      initPromise = undefined;
      throw error;
    });
  }

  return initPromise;
}

export function isSupportedContentType(contentType) {
  return SUPPORTED_CONTENT_TYPES.has(contentType);
}

export async function decodeImage(buffer, contentType) {
  await ensureCodecsInitialized();

  if (contentType === "image/jpeg" || contentType === "image/jpg") {
    return decodeJpeg(buffer);
  }

  if (contentType === "image/png") {
    return decodePng(buffer);
  }

  throw new Error(`Unsupported content type: ${contentType}`);
}

export async function encodeImageToWebp(imageData, quality) {
  await ensureCodecsInitialized();
  return encodeWebp(imageData, { quality });
}
