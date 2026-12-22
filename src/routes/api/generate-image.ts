import { createFileRoute } from "@tanstack/react-router";

import { generateImage, imageSettings } from "@/lib/image-gateway.server";

const BANNER_HINT =
  " Wide landscape banner. Keep the main subject in the middle band of the picture, with nothing important near the top or bottom edges.";

export const Route = createFileRoute("/api/generate-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const { prompt, stream = true } = await request.json();
        if (typeof prompt !== "string" || prompt.trim().length < 4 || prompt.length > 1200) {
          return new Response("A banner idea (4–1200 characters) is required", { status: 400 });
        }
        const upstream = await generateImage({ ...imageSettings, apiKey }, `${prompt.trim()}${BANNER_HINT}`, stream);
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
