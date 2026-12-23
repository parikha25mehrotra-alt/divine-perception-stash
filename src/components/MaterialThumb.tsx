import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PhotoCapture, type PhotoResult } from "@/components/PhotoCapture";
import { toDataUrl } from "@/lib/photo/enhance";
import { listMaterialPhotos, setMaterialPhoto } from "@/lib/material-photos.functions";
import type { MaterialRow } from "@/lib/inventory-store";

/** Every material's photo link, fetched once and shared by all thumbnails. */
export function useMaterialPhotos() {
  const list = useServerFn(listMaterialPhotos);
  return useQuery({ queryKey: ["material_photos"], queryFn: () => list(), staleTime: 1000 * 60 * 60 });
}

const isFabric = (m: Pick<MaterialRow, "unit" | "category">) => m.unit === "cm2" || m.category.endsWith("fabric");

/** Tap the picture to take a new photo. Fabrics fill the box; other items sit whole on white. */
export function MaterialThumb({ m, size = "h-12 w-12" }: { m: MaterialRow; size?: string }) {
  const qc = useQueryClient();
  const save = useServerFn(setMaterialPhoto);
  const { data: photos } = useMaterialPhotos();
  const [open, setOpen] = useState(false);
  const url = photos?.[m.id];
  const fabric = isFabric(m);

  async function done(result: PhotoResult) {
    const image = await toDataUrl(result.blob, 1200);
    await save({ data: { material_id: m.id, image } });
    await qc.invalidateQueries({ queryKey: ["material_photos"] });
    toast.success(`Photo saved for ${m.name}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={url ? "Retake photo" : "Take photo"}
        aria-label={`${url ? "Retake" : "Take"} photo of ${m.name}`}
        className={`${size} shrink-0 overflow-hidden rounded-xl border-4 border-foreground bg-white transition-transform hover:-translate-y-0.5`}
        style={!url && m.color_hex ? { backgroundColor: m.color_hex } : undefined}
      >
        {url ? (
          <img src={url} alt={m.name} loading="lazy" className={`h-full w-full ${fabric ? "object-cover" : "object-contain"}`} />
        ) : (
          <span className="text-lg">📸</span>
        )}
      </button>
      <PhotoCapture
        open={open}
        title={m.name}
        defaultKind={fabric ? "fabric" : "item"}
        onClose={() => setOpen(false)}
        onDone={done}
      />
    </>
  );
}
