import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";

const ACCEPT = ".pdf,.docx,.txt";

export default function UploadZone({ onFile, disabled = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handle = (file) => {
    if (!file) return;
    const okExt = /\.(pdf|docx|txt)$/i.test(file.name);
    if (!okExt) {
      alert("Please upload a PDF, DOCX, or TXT file.");
      return;
    }
    onFile?.(file);
  };

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const f = e.dataTransfer?.files?.[0];
      handle(f);
    },
    [disabled, onFile]
  );

  return (
    <motion.label
      htmlFor="artic-upload-input"
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      data-testid="upload-zone"
      whileHover={!disabled ? { scale: 1.005 } : {}}
      className={`group relative flex flex-col items-center justify-center cursor-pointer rounded-lg border ${
        dragging ? "border-white/60 bg-white/5" : "border-white/15"
      } ${disabled ? "opacity-50 pointer-events-none" : ""} px-8 py-14 transition-colors`}
      style={{ background: "rgba(255,255,255,0.02)" }}
    >
      <input
        ref={inputRef}
        id="artic-upload-input"
        data-testid="upload-input"
        type="file"
        accept={ACCEPT}
        className="hidden"
        disabled={disabled}
        onChange={(e) => handle(e.target.files?.[0])}
      />
      <div className="mb-4 w-12 h-12 rounded-md border border-white/15 flex items-center justify-center">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-white/80">
          <path d="M12 17V3M12 3l-4 4M12 3l4 4" />
          <path d="M5 21h14" />
        </svg>
      </div>
      <div className="font-display text-lg text-white">Drop a contract to begin</div>
      <div className="mt-1 text-[13px] text-white/50">PDF, DOCX or TXT · up to 10MB</div>
      <div className="mt-5 mono-overline text-white/40">or click to browse</div>
    </motion.label>
  );
}
