"use client";

import React, { useCallback, useRef, useState } from "react";
import { Upload, ImageIcon, X } from "lucide-react";

interface ImageUploaderProps {
  onImageSelect: (dataUrl: string) => void;
  currentImage: string | null;
  onClear: () => void;
}

export default function ImageUploader({ onImageSelect, currentImage, onClear }: ImageUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) onImageSelect(result);
    };
    reader.readAsDataURL(file);
  }, [onImageSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragging(false), []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  if (currentImage) {
    return (
      <div className="animate-fade-in" style={{ position: "relative" }}>
        <div
          style={{
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            border: "1px solid var(--border-default)",
            position: "relative",
          }}
        >
          <img
            src={currentImage}
            alt="Background preview"
            style={{
              width: "100%",
              height: "200px",
              objectFit: "cover",
              display: "block",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent)",
              display: "flex",
              alignItems: "flex-end",
              padding: "1rem",
            }}
          >
            <span style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.8)", fontWeight: 500 }}>
              ✓ Background image loaded
            </span>
          </div>
          <button
            onClick={onClear}
            className="btn btn-icon"
            style={{
              position: "absolute",
              top: "0.5rem",
              right: "0.5rem",
              background: "rgba(0,0,0,0.6)",
              color: "white",
              backdropFilter: "blur(8px)",
            }}
            title="Remove image"
          >
            <X size={16} />
          </button>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          className="btn btn-secondary"
          style={{ width: "100%", marginTop: "0.75rem" }}
        >
          <Upload size={16} /> Change Image
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleChange}
          style={{ display: "none" }}
        />
      </div>
    );
  }

  return (
    <div
      className={`upload-zone ${dragging ? "dragging" : ""}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "var(--radius-lg)",
            background: "rgba(139, 92, 246, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ImageIcon size={28} style={{ color: "var(--accent-purple)" }} />
        </div>
        <div>
          <p style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.25rem" }}>
            Drop your background image here
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            or click to browse • JPG, PNG, WebP
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        style={{ display: "none" }}
      />
    </div>
  );
}
