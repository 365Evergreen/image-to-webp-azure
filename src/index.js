import { decodeImage, encodeImageToWebp, isSupportedContentType } from "./codecs.js";

const DEFAULT_WEBP_QUALITY = 80;
const ROUTE_PATH = "/convert";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function getRequestContentType(request) {
  const rawValue = request.headers.get("content-type");
  if (!rawValue) {
    return null;
  }

  return rawValue.split(";")[0].trim().toLowerCase();
}

function getRequestedQuality(url) {
  const qualityParam = url.searchParams.get("quality");
  if (!qualityParam) {
    return DEFAULT_WEBP_QUALITY;
  }

  const quality = Number(qualityParam);
  if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
    return null;
  }

  return quality;
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (request.method === "GET" && url.pathname === "/") {
      return jsonResponse({
        service: "image-to-webp-worker",
        route: "POST /convert?quality=1-100",
        defaults: {
          quality: DEFAULT_WEBP_QUALITY,
          output: "image/webp",
          inputs: ["image/jpeg", "image/jpg", "image/png"],
        },
      });
    }

    if (request.method !== "POST" || url.pathname !== ROUTE_PATH) {
      return jsonResponse({ error: "Route not found" }, 404);
    }

    const quality = getRequestedQuality(url);
    if (quality === null) {
      return jsonResponse({ error: "Invalid quality. Use an integer between 1 and 100." }, 400);
    }

    const contentType = getRequestContentType(request);
    if (!contentType || !isSupportedContentType(contentType)) {
      return jsonResponse(
        { error: "Unsupported content type. Use image/jpeg, image/jpg, or image/png." },
        415,
      );
    }

    const sourceBuffer = await request.arrayBuffer();
    if (sourceBuffer.byteLength === 0) {
      return jsonResponse({ error: "Request body is empty." }, 400);
    }

    try {
      const decodedImage = await decodeImage(sourceBuffer, contentType);
      const webpBuffer = await encodeImageToWebp(decodedImage, quality);

      return new Response(webpBuffer, {
        status: 200,
        headers: {
          ...corsHeaders(),
          "content-type": "image/webp",
          "cache-control": "no-store",
          "x-webp-quality": String(quality),
        },
      });
    } catch (error) {
      return jsonResponse(
        {
          error: "Failed to convert image.",
          details: error instanceof Error ? error.message : "Unknown conversion error",
        },
        400,
      );
    }
  },
};
