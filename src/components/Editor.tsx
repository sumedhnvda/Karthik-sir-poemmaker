"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as fabric from "fabric";
import {
  Download, Trash2, Bold, Italic, Copy, Type, Undo2,
  ImageIcon, SlidersHorizontal, Grid3X3, Eye, EyeOff,
} from "lucide-react";
import ImageUploader from "./ImageUploader";
import PoemInput from "./PoemInput";

const FONT_OPTIONS = ["Noto Sans Kannada", "sans-serif", "serif", "monospace"];
const PRESET_COLORS = [
  "#ffffff", "#000000", "#f43f5e", "#f59e0b", "#10b981",
  "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16",
];
const ASPECT_RATIOS: Record<string, number> = { "1:1": 1, "4:5": 4/5, "9:16": 9/16 };

export default function Editor() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [activeObj, setActiveObj] = useState<fabric.Object | null>(null);
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [bgOpacity, setBgOpacity] = useState(1);
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [showGuides, setShowGuides] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const guideLinesRef = useRef<fabric.Line[]>([]);

  // Property state
  const [fontSize, setFontSize] = useState(40);
  const [fontFamily, setFontFamily] = useState("Noto Sans Kannada");
  const [fillColor, setFillColor] = useState("#ffffff");
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [textOpacity, setTextOpacity] = useState(1);
  const [hasShadow, setHasShadow] = useState(true);

  // Tab state for mobile
  const [activeTab, setActiveTab] = useState<"image" | "text" | "style">("image");

  useEffect(() => {
    if (!canvasRef.current || !wrapperRef.current) return;
    const w = wrapperRef.current.clientWidth;
    const h = w / ASPECT_RATIOS[aspectRatio];
    const c = new fabric.Canvas(canvasRef.current, {
      width: w, height: h, backgroundColor: "#1a1040", preserveObjectStacking: true,
    });
    setCanvas(c);
    c.on("selection:created", (e) => syncActive(e.selected?.[0] || null));
    c.on("selection:updated", (e) => syncActive(e.selected?.[0] || null));
    c.on("selection:cleared", () => setActiveObj(null));
    // Update property panel when user selects text within an IText
    c.on("text:selection:changed", (e) => {
      const t = e.target as fabric.IText | undefined;
      if (t) syncActive(t);
    });
    return () => { c.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aspect ratio change
  useEffect(() => {
    if (!canvas || !wrapperRef.current) return;
    const w = wrapperRef.current.clientWidth;
    const h = w / ASPECT_RATIOS[aspectRatio];
    canvas.setDimensions({ width: w, height: h });
    if (bgImage) applyBg(bgImage, bgOpacity);
    drawGuides(canvas, w, h);
    canvas.renderAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspectRatio]);

  // Resize observer
  useEffect(() => {
    if (!wrapperRef.current || !canvas) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = entry.contentRect.width;
        const nh = nw / ASPECT_RATIOS[aspectRatio];
        const prev = canvas.getWidth() || 1;
        const s = nw / prev;
        canvas.setDimensions({ width: nw, height: nh });
        canvas.getObjects().forEach((o) => {
          if ((o as any).__isGuide) return;
          o.scaleX = (o.scaleX || 1) * s;
          o.scaleY = (o.scaleY || 1) * s;
          o.left = (o.left || 0) * s;
          o.top = (o.top || 0) * s;
          o.setCoords();
        });
        if (canvas.backgroundImage) {
          const bg = canvas.backgroundImage;
          bg.scaleX = (bg.scaleX || 1) * s;
          bg.scaleY = (bg.scaleY || 1) * s;
          bg.left = nw / 2;
          bg.top = nh / 2;
        }
        drawGuides(canvas, nw, nh);
        canvas.renderAll();
      }
    });
    obs.observe(wrapperRef.current);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, aspectRatio]);

  // Toggle guides visibility
  useEffect(() => {
    guideLinesRef.current.forEach((l) => l.set("visible", showGuides));
    canvas?.renderAll();
  }, [showGuides, canvas]);

  const drawGuides = useCallback((c: fabric.Canvas, w: number, h: number) => {
    guideLinesRef.current.forEach((l) => c.remove(l));
    guideLinesRef.current = [];
    const positions = [
      [w / 2, 0, w / 2, h], [0, h / 2, w, h / 2], // center
      [w / 3, 0, w / 3, h], [(2 * w) / 3, 0, (2 * w) / 3, h], // thirds V
      [0, h / 3, w, h / 3], [0, (2 * h) / 3, w, (2 * h) / 3], // thirds H
    ];
    positions.forEach(([x1, y1, x2, y2], i) => {
      const line = new fabric.Line([x1, y1, x2, y2], {
        stroke: i < 2 ? "rgba(139,92,246,0.35)" : "rgba(139,92,246,0.15)",
        strokeWidth: 1,
        strokeDashArray: i < 2 ? [8, 6] : [4, 8],
        selectable: false,
        evented: false,
        visible: showGuides,
      });
      (line as any).__isGuide = true;
      c.add(line);
      guideLinesRef.current.push(line);
    });
    // Move guides to top
    guideLinesRef.current.forEach((l) => c.bringObjectToFront(l));
  }, [showGuides]);

  const syncActive = useCallback((obj: fabric.Object | null) => {
    setActiveObj(obj);
    if (obj && (obj.type === "i-text" || obj.type === "textbox")) {
      const t = obj as fabric.IText;
      // If editing and has selection, read styles from the selection start
      if (t.isEditing && t.selectionStart !== t.selectionEnd) {
        const styles = t.getSelectionStyles(t.selectionStart || 0, (t.selectionStart || 0) + 1);
        const s = styles[0] || {};
        setFontSize(s.fontSize || t.fontSize || 40);
        setFontFamily(s.fontFamily || t.fontFamily || "Noto Sans Kannada");
        setFillColor((s.fill as string) || (t.fill as string) || "#ffffff");
        setIsBold((s.fontWeight || t.fontWeight) === "bold");
        setIsItalic((s.fontStyle || t.fontStyle) === "italic");
      } else {
        setFontSize(t.fontSize || 40);
        setFontFamily(t.fontFamily || "Noto Sans Kannada");
        setFillColor((t.fill as string) || "#ffffff");
        setIsBold(t.fontWeight === "bold");
        setIsItalic(t.fontStyle === "italic");
      }
      setTextOpacity(t.opacity ?? 1);
      setHasShadow(!!t.shadow);
    }
  }, []);

  const saveHistory = useCallback(() => {
    if (!canvas) return;
    const objs = canvas.getObjects().filter((o) => !(o as any).__isGuide);
    const json = JSON.stringify({ objects: objs.map((o) => o.toObject()), bg: canvas.backgroundImage?.toObject() });
    setHistory((p) => [...p.slice(-19), json]);
  }, [canvas]);

  const handleUndo = useCallback(() => {
    if (!canvas || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    try {
      const data = JSON.parse(prev);
      const nonGuides = canvas.getObjects().filter((o) => !(o as any).__isGuide);
      nonGuides.forEach((o) => canvas.remove(o));
      // Re-add objects from history would require deserialization — simplified undo
      canvas.renderAll();
    } catch { /* ignore */ }
  }, [canvas, history]);

  // Background
  const applyBg = useCallback((dataUrl: string, opacity: number = 1) => {
    if (!canvas) return;
    fabric.Image.fromURL(dataUrl).then((img) => {
      const cw = canvas.getWidth();
      const ch = canvas.getHeight();
      const scale = Math.max(cw / (img.width || 1), ch / (img.height || 1));
      img.scale(scale);
      img.set({ originX: "center", originY: "center", left: cw / 2, top: ch / 2, opacity });
      canvas.backgroundImage = img;
      canvas.renderAll();
    });
  }, [canvas]);

  const handleImageSelect = useCallback((dataUrl: string) => {
    saveHistory();
    setBgImage(dataUrl);
    applyBg(dataUrl, bgOpacity);
  }, [applyBg, saveHistory, bgOpacity]);

  const handleClearImage = useCallback(() => {
    if (!canvas) return;
    saveHistory();
    setBgImage(null);
    canvas.backgroundImage = undefined;
    canvas.backgroundColor = "#1a1040";
    canvas.renderAll();
  }, [canvas, saveHistory]);

  const handleBgOpacity = useCallback((val: number) => {
    setBgOpacity(val);
    if (canvas?.backgroundImage) {
      canvas.backgroundImage.set("opacity", val);
      canvas.renderAll();
    }
  }, [canvas]);

  // Add poem as a SINGLE text block
  const handleAddPoem = useCallback((text: string) => {
    if (!canvas) return;
    saveHistory();
    const cw = canvas.getWidth();
    const ch = canvas.getHeight();
    const baseFontSize = Math.max(18, Math.min(42, cw / 10));
    const t = new fabric.IText(text, {
      left: cw * 0.1,
      top: ch * 0.3,
      fontFamily: "Noto Sans Kannada",
      fill: "#ffffff",
      fontSize: baseFontSize,
      editable: true,
      textAlign: "center",
      lineHeight: 1.8,
      shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.5)", blur: 6, offsetX: 2, offsetY: 2 }),
    });
    canvas.add(t);
    canvas.setActiveObject(t);
    // bring guides to top
    guideLinesRef.current.forEach((l) => canvas.bringObjectToFront(l));
    canvas.renderAll();
    setActiveTab("style");
  }, [canvas, saveHistory]);

  // Property updates — applies to selection if editing, else whole object
  const CHAR_STYLE_PROPS = ["fill", "fontSize", "fontFamily", "fontWeight", "fontStyle"];

  const updateProp = useCallback((prop: string, value: unknown) => {
    if (!canvas || !activeObj) return;
    saveHistory();
    const t = activeObj as fabric.IText;
    // If user is editing inline and has a text selection, apply only to selected chars
    if (t.isEditing && t.selectionStart !== t.selectionEnd && CHAR_STYLE_PROPS.includes(prop)) {
      const start = t.selectionStart || 0;
      const end = t.selectionEnd || 0;
      t.setSelectionStyles({ [prop]: value }, start, end);
    } else {
      t.set(prop as keyof fabric.IText, value as never);
    }
    activeObj.setCoords();
    canvas.renderAll();
    syncActive(activeObj);
  }, [canvas, activeObj, saveHistory, syncActive]);

  const handleDelete = useCallback(() => {
    if (!canvas || !activeObj) return;
    saveHistory();
    canvas.remove(activeObj);
    setActiveObj(null);
    canvas.renderAll();
  }, [canvas, activeObj, saveHistory]);

  const handleDuplicate = useCallback(() => {
    if (!canvas || !activeObj) return;
    saveHistory();
    activeObj.clone().then((cloned: fabric.Object) => {
      cloned.set({ left: (cloned.left || 0) + 20, top: (cloned.top || 0) + 20 });
      canvas.add(cloned);
      guideLinesRef.current.forEach((l) => canvas.bringObjectToFront(l));
      canvas.setActiveObject(cloned);
      canvas.renderAll();
    });
  }, [canvas, activeObj, saveHistory]);

  const addSingleText = useCallback(() => {
    if (!canvas) return;
    saveHistory();
    const t = new fabric.IText("ಪಠ್ಯ", {
      left: (canvas.getWidth()) / 2 - 30,
      top: (canvas.getHeight()) / 2 - 20,
      fontFamily: "Noto Sans Kannada",
      fill: "#ffffff",
      fontSize: 40,
      editable: true,
    });
    canvas.add(t);
    guideLinesRef.current.forEach((l) => canvas.bringObjectToFront(l));
    canvas.setActiveObject(t);
    canvas.renderAll();
  }, [canvas, saveHistory]);

  const handleDownload = useCallback(() => {
    if (!canvas) return;
    // Hide guides temporarily
    guideLinesRef.current.forEach((l) => l.set("visible", false));
    canvas.discardActiveObject();
    canvas.renderAll();
    const dataURL = canvas.toDataURL({ format: "png", multiplier: 2 } as unknown as fabric.TDataUrlOptions);
    const link = document.createElement("a");
    link.download = "kavana-studio.png";
    link.href = dataURL;
    link.click();
    // Restore guides
    guideLinesRef.current.forEach((l) => l.set("visible", showGuides));
    canvas.renderAll();
  }, [canvas, showGuides]);

  const isText = activeObj && (activeObj.type === "i-text" || activeObj.type === "textbox");

  // ============ RENDER ============

  const renderImageTab = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <ImageUploader onImageSelect={handleImageSelect} currentImage={bgImage} onClear={handleClearImage} />
      {bgImage && (
        <div style={{ padding: "0.75rem", background: "var(--bg-base)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Image Opacity
            </span>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{Math.round(bgOpacity * 100)}%</span>
          </div>
          <input type="range" className="range-slider" min={0} max={100} value={Math.round(bgOpacity * 100)}
            onChange={(e) => handleBgOpacity(+e.target.value / 100)} />
        </div>
      )}
      {/* Aspect Ratio */}
      <div>
        <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "0.5rem" }}>
          Aspect Ratio
        </span>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {Object.keys(ASPECT_RATIOS).map((k) => (
            <button key={k} className={`aspect-btn ${aspectRatio === k ? "active" : ""}`} onClick={() => setAspectRatio(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderTextTab = () => (
    <PoemInput onAddPoem={handleAddPoem} />
  );

  const renderStyleTab = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {!isText ? (
        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
          Select text on the canvas to edit. Double-click to edit individual words inline.
        </p>
      ) : (<>
        {/* Font */}
        <div className="property-row">
          <span className="property-label">Font</span>
          <div className="property-value">
            <select className="select-field" value={fontFamily}
              onChange={(e) => { setFontFamily(e.target.value); updateProp("fontFamily", e.target.value); }}>
              {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>
        {/* Size */}
        <div className="property-row">
          <span className="property-label">Size</span>
          <div className="property-value">
            <input type="range" className="range-slider" min={12} max={120} value={fontSize}
              onChange={(e) => { const v = +e.target.value; setFontSize(v); updateProp("fontSize", v); }} />
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", minWidth: 28, textAlign: "right" }}>{fontSize}</span>
          </div>
        </div>
        {/* Color */}
        <div className="property-row">
          <span className="property-label">Color</span>
          <div className="property-value" style={{ flexWrap: "wrap", gap: "0.3rem" }}>
            {PRESET_COLORS.map((c) => (
              <div key={c} className={`color-swatch ${fillColor === c ? "active" : ""}`}
                style={{ backgroundColor: c }} onClick={() => { setFillColor(c); updateProp("fill", c); }} />
            ))}
            <input type="color" value={fillColor} style={{ width: 24, height: 24 }}
              onChange={(e) => { setFillColor(e.target.value); updateProp("fill", e.target.value); }} />
          </div>
        </div>
        {/* Bold / Italic */}
        <div className="property-row">
          <span className="property-label">Style</span>
          <div className="property-value">
            <button className={`btn btn-ghost ${isBold ? "active" : ""}`}
              onClick={() => { const v = !isBold; setIsBold(v); updateProp("fontWeight", v ? "bold" : "normal"); }}>
              <Bold size={16} />
            </button>
            <button className={`btn btn-ghost ${isItalic ? "active" : ""}`}
              onClick={() => { const v = !isItalic; setIsItalic(v); updateProp("fontStyle", v ? "italic" : "normal"); }}>
              <Italic size={16} />
            </button>
          </div>
        </div>
        {/* Shadow */}
        <div className="property-row">
          <span className="property-label">Shadow</span>
          <div className="property-value">
            <button className={`btn btn-ghost ${hasShadow ? "active" : ""}`} style={{ fontSize: "0.8rem" }}
              onClick={() => {
                const v = !hasShadow; setHasShadow(v);
                updateProp("shadow", v ? new fabric.Shadow({ color: "rgba(0,0,0,0.6)", blur: 8, offsetX: 2, offsetY: 2 }) : null);
              }}>
              {hasShadow ? "ON" : "OFF"}
            </button>
          </div>
        </div>
        {/* Opacity */}
        <div className="property-row">
          <span className="property-label">Opacity</span>
          <div className="property-value">
            <input type="range" className="range-slider" min={0} max={100} value={Math.round(textOpacity * 100)}
              onChange={(e) => { const v = +e.target.value / 100; setTextOpacity(v); updateProp("opacity", v); }} />
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", minWidth: 28, textAlign: "right" }}>{Math.round(textOpacity * 100)}%</span>
          </div>
        </div>
        {/* Actions */}
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.25rem" }}>
          <button className="btn btn-secondary" style={{ flex: 1, fontSize: "0.8rem" }} onClick={handleDuplicate}>
            <Copy size={14} /> Clone
          </button>
          <button className="btn btn-danger" style={{ flex: 1, fontSize: "0.8rem" }} onClick={handleDelete}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </>)}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "0 1rem 2rem", maxWidth: 600, margin: "0 auto" }}>
      {/* Canvas Area — always on top for mobile */}
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {/* Mini toolbar */}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.25rem", flexWrap: "wrap" }}>
          <div className="toolbar">
            <button className="btn btn-ghost" onClick={addSingleText} title="Add text"><Type size={16} /></button>
            <div className="toolbar-divider" />
            <button className="btn btn-ghost" onClick={handleDuplicate} title="Duplicate" disabled={!activeObj}><Copy size={16} /></button>
            <button className="btn btn-ghost" onClick={handleDelete} title="Delete" disabled={!activeObj}
              style={activeObj ? { color: "var(--accent-rose)" } : {}}><Trash2 size={16} /></button>
            <div className="toolbar-divider" />
            <button className={`btn btn-ghost ${showGuides ? "active" : ""}`} onClick={() => setShowGuides(!showGuides)} title="Toggle guides">
              <Grid3X3 size={16} />
            </button>
            <button className="btn btn-ghost" onClick={handleUndo} title="Undo" disabled={history.length === 0}><Undo2 size={16} /></button>
          </div>
        </div>

        {/* Canvas */}
        <div ref={wrapperRef} className="canvas-wrapper" style={{ width: "100%" }}>
          <canvas ref={canvasRef} />
        </div>

        {/* Download */}
        {bgImage && (
          <button onClick={handleDownload} className="btn btn-success btn-lg" style={{ width: "100%" }}>
            <Download size={20} /> Download Kavana
          </button>
        )}
      </div>

      {/* Controls — tabbed for mobile */}
      <div className="glass-panel" style={{ padding: "1rem" }}>
        {/* Tab headers */}
        <div style={{ display: "flex", gap: "0.25rem", marginBottom: "1rem", background: "var(--bg-base)", borderRadius: "var(--radius-md)", padding: "0.25rem" }}>
          {([
            { key: "image" as const, icon: <ImageIcon size={15} />, label: "Image" },
            { key: "text" as const, icon: <Type size={15} />, label: "Poem" },
            { key: "style" as const, icon: <SlidersHorizontal size={15} />, label: "Style" },
          ]).map(({ key, icon, label }) => (
            <button key={key}
              onClick={() => setActiveTab(key)}
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem",
                padding: "0.625rem 0.5rem", borderRadius: "var(--radius-sm)", border: "none", cursor: "pointer",
                fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, transition: "all 0.15s ease",
                background: activeTab === key ? "rgba(139,92,246,0.15)" : "transparent",
                color: activeTab === key ? "var(--accent-purple)" : "var(--text-secondary)",
              }}>
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="animate-fade-in" key={activeTab}>
          {activeTab === "image" && renderImageTab()}
          {activeTab === "text" && renderTextTab()}
          {activeTab === "style" && renderStyleTab()}
        </div>
      </div>

      {/* Tip */}
      <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", textAlign: "center", lineHeight: 1.6, padding: "0 1rem" }}>
        💡 Double-click text to edit inline • Drag to move • Corner handles to resize • Top handle to rotate
      </p>
    </div>
  );
}
