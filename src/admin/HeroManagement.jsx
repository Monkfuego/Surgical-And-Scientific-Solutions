import React, { useEffect, useState } from "react";
import { ImagePlus, Trash2, GripVertical } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { getHeroImages, saveHeroImages } from "../lib/heroImages";

const REQUIRED_DIMENSIONS = "Recommended: 1800 × 700 px (minimum 16:6 ratio)";

export function HeroManagement() {
  const [images, setImages] = useState([]);
  const [url, setUrl] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  useEffect(() => setImages(getHeroImages()), []);

  const persist = (next) => {
    setImages(next);
    saveHeroImages(next);
  };

  const addImage = (event) => {
    event.preventDefault();
    if (!url.trim()) return;
    persist([...images, { id: `hero-${Date.now()}`, url: url.trim(), alt: "Healthcare supply hero image" }]);
    setUrl("");
  };

  const uploadImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    const reader = new FileReader();
    reader.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 70));
    };
    reader.onerror = () => {
      setUploading(false);
      setUploadProgress(0);
    };
    reader.onload = () => {
      const source = new window.Image();
      source.onload = () => {
        const targetRatio = 16 / 6;
        const sourceRatio = source.width / source.height;
        const cropWidth = sourceRatio > targetRatio ? source.height * targetRatio : source.width;
        const cropHeight = sourceRatio > targetRatio ? source.height : source.width / targetRatio;
        const canvas = document.createElement("canvas");
        canvas.width = 1800;
        canvas.height = 675;
        const context = canvas.getContext("2d");
        context.drawImage(source, (source.width - cropWidth) / 2, (source.height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
        setUploadProgress(100);
        persist([...images, { id: `hero-${Date.now()}`, url: canvas.toDataURL("image/jpeg", 0.86), alt: file.name }]);
        window.setTimeout(() => {
          setUploading(false);
          setUploadProgress(0);
        }, 350);
      };
      source.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">Hero images</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage the automatic homepage background carousel.</p>
      </div>
      <div className="rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm text-primary">
        <strong>Image guidelines:</strong> {REQUIRED_DIMENSIONS}. Local uploads are center-cropped to 1800 × 675 before saving; images never stretch.
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <form onSubmit={addImage} className="flex gap-2">
          <div className="flex-1"><Input id="hero-image-url" label="Image URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." /></div>
          <Button type="submit" className="mt-7 bg-primary text-primary-foreground">Add URL</Button>
        </form>
        <div>
          <label htmlFor="hero-image-upload" className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-primary hover:bg-accent/90 sm:mt-7">
            <ImagePlus size={16} /> {uploading ? `Processing ${uploadProgress}%` : "Upload image"}
          </label>
          <input id="hero-image-upload" type="file" accept="image/*" onChange={uploadImage} disabled={uploading} className="sr-only" />
        </div>
      </div>
      {uploading && <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${uploadProgress}%` }} /></div>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <div key={image.id} className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="relative aspect-[16/6] bg-muted"><img src={image.url} alt={image.alt} className="h-full w-full object-cover" /></div>
            <div className="flex items-center gap-2 p-3">
              <GripVertical size={16} className="text-muted-foreground" />
              <span className="flex-1 text-sm font-medium text-primary">Slide {index + 1}</span>
              <button type="button" onClick={() => persist(images.filter((item) => item.id !== image.id))} className="text-destructive hover:opacity-80" aria-label={`Remove slide ${index + 1}`}><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
