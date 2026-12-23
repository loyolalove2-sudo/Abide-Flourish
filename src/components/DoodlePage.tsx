import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Brush,
  Eraser,
  Highlighter,
  Maximize2,
  Minimize2,
  PenTool,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react';
import { DoodlePaperStyle, DoodleTool } from '../types/journal';

export interface DoodlePageHandle {
  getDataUrl: () => string | null;
}

interface DoodlePageProps {
  dateKey: string;
  initialDataUrl: string | null;
  paperStyle: DoodlePaperStyle;
  expanded: boolean;
  onToggleExpand: () => void;
  onPaperStyleChange: (style: DoodlePaperStyle) => void;
  onDoodleChange: (dataUrl: string | null) => void;
}

const INK_SWATCHES = [
  { id: 'espresso', label: 'Espresso Brown', hex: '#3A241A' },
  { id: 'sepia', label: 'Warm Sepia', hex: '#6B4423' },
  { id: 'gold', label: 'Antique Gold', hex: '#A68145' },
  { id: 'taupe', label: 'Dusty Taupe', hex: '#7D695E' },
  { id: 'charcoal', label: 'Soft Charcoal', hex: '#44403C' },
] as const;

const PAPER_STYLES: { id: DoodlePaperStyle; label: string }[] = [
  { id: 'blank', label: 'Blank' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'lined', label: 'Lined' },
];

const MAX_HISTORY = 24;

function isCanvasBlank(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return true;
  const { width, height } = canvas;
  if (width === 0 || height === 0) return true;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < pixels.length; i += 16) {
    if (pixels[i] !== 0) return false;
  }
  return true;
}

export const DoodlePage = forwardRef<DoodlePageHandle, DoodlePageProps>(
  function DoodlePage(
    {
      dateKey,
      initialDataUrl,
      paperStyle,
      expanded,
      onToggleExpand,
      onPaperStyleChange,
      onDoodleChange,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const [tool, setTool] = useState<DoodleTool>('pen');
    const [inkColor, setInkColor] = useState<string>(INK_SWATCHES[0].hex);
    const [strokeSize, setStrokeSize] = useState<number>(3);
    const [confirmClear, setConfirmClear] = useState(false);

    const historyRef = useRef<(string | null)[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false, hasArt: false });

    const isDrawingRef = useRef(false);
    const lastPointRef = useRef<{ x: number; y: number } | null>(null);
    const activeDataUrlRef = useRef<string | null>(initialDataUrl);
    const currentDateKeyRef = useRef<string>(dateKey);

    const syncHistoryMeta = useCallback(() => {
      const idx = historyIndexRef.current;
      const len = historyRef.current.length;
      setHistoryMeta({
        canUndo: idx > 0,
        canRedo: idx < len - 1,
        hasArt: Boolean(activeDataUrlRef.current),
      });
    }, []);

    const drawDataUrlOnCanvas = useCallback((dataUrl: string | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cssW = canvas.clientWidth || 1;
      const cssH = canvas.clientHeight || 1;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      if (!dataUrl) return;

      const img = new Image();
      img.onload = () => {
        const currentCanvas = canvasRef.current;
        if (!currentCanvas) return;
        const c = currentCanvas.getContext('2d');
        if (!c) return;
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, currentCanvas.width, currentCanvas.height);
        c.restore();

        // Preserve aspect ratio cleanly when switching between split and expanded view
        const scale = Math.min(cssW / img.naturalWidth, cssH / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = (cssW - drawW) / 2;
        const dy = (cssH - drawH) / 2;
        c.drawImage(img, dx, dy, drawW, drawH);
      };
      img.src = dataUrl;
    }, []);

    const resizeCanvasToContainer = useCallback(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (canvas.width === targetW && canvas.height === targetH) return;

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
      drawDataUrlOnCanvas(activeDataUrlRef.current);
    }, [drawDataUrlOnCanvas]);

    // Load canvas only when date changes or when stored data loads asynchronously from disk
    useEffect(() => {
      const dateChanged = currentDateKeyRef.current !== dateKey;
      if (!dateChanged && initialDataUrl === activeDataUrlRef.current) {
        return;
      }
      currentDateKeyRef.current = dateKey;
      activeDataUrlRef.current = initialDataUrl;
      historyRef.current = [initialDataUrl];
      historyIndexRef.current = 0;
      setConfirmClear(false);
      syncHistoryMeta();

      resizeCanvasToContainer();
      drawDataUrlOnCanvas(initialDataUrl);
    }, [dateKey, initialDataUrl, drawDataUrlOnCanvas, resizeCanvasToContainer, syncHistoryMeta]);

    // Allow Escape to exit expanded fullscreen sketch mode
    useEffect(() => {
      if (!expanded) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onToggleExpand();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [expanded, onToggleExpand]);

    // Observe layout size changes (orientation change, split vs expanded toggle)
    useEffect(() => {
      resizeCanvasToContainer();
      const container = containerRef.current;
      if (!container || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        resizeCanvasToContainer();
      });
      observer.observe(container);
      return () => observer.disconnect();
    }, [expanded, resizeCanvasToContainer]);

    useImperativeHandle(
      ref,
      () => ({
        getDataUrl: () => activeDataUrlRef.current,
      }),
      [],
    );

    const commitSnapshot = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dataUrl = isCanvasBlank(canvas) ? null : canvas.toDataURL('image/png');
      activeDataUrlRef.current = dataUrl;

      const nextHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
      nextHistory.push(dataUrl);
      if (nextHistory.length > MAX_HISTORY) {
        nextHistory.shift();
      }
      historyRef.current = nextHistory;
      historyIndexRef.current = nextHistory.length - 1;
      syncHistoryMeta();
      onDoodleChange(dataUrl);
    }, [onDoodleChange, syncHistoryMeta]);

    const handleUndo = () => {
      if (historyIndexRef.current <= 0) return;
      historyIndexRef.current -= 1;
      const snap = historyRef.current[historyIndexRef.current];
      activeDataUrlRef.current = snap;
      drawDataUrlOnCanvas(snap);
      syncHistoryMeta();
      onDoodleChange(snap);
    };

    const handleRedo = () => {
      if (historyIndexRef.current >= historyRef.current.length - 1) return;
      historyIndexRef.current += 1;
      const snap = historyRef.current[historyIndexRef.current];
      activeDataUrlRef.current = snap;
      drawDataUrlOnCanvas(snap);
      syncHistoryMeta();
      onDoodleChange(snap);
    };

    const handleClear = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      setConfirmClear(false);
      activeDataUrlRef.current = null;
      const nextHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
      nextHistory.push(null);
      if (nextHistory.length > MAX_HISTORY) nextHistory.shift();
      historyRef.current = nextHistory;
      historyIndexRef.current = nextHistory.length - 1;
      syncHistoryMeta();
      onDoodleChange(null);
    };

    const getPointerPosition = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const computeLineWidth = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      const pressureFactor = e.pointerType === 'pen' ? 0.45 + pressure * 1.1 : 1;
      if (tool === 'highlighter') return Math.max(10, strokeSize * 3.8);
      if (tool === 'eraser') return Math.max(14, strokeSize * 4);
      if (tool === 'brush') return Math.max(2, strokeSize * 1.85 * pressureFactor);
      return Math.max(1.2, strokeSize * pressureFactor);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      setConfirmClear(false);
      isDrawingRef.current = true;
      const pt = getPointerPosition(e);
      lastPointRef.current = pt;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000000';
      } else if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = inkColor;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = tool === 'brush' ? 0.88 : 1;
        ctx.fillStyle = inkColor;
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, computeLineWidth(e) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current) return;
      const canvas = canvasRef.current;
      const last = lastPointRef.current;
      if (!canvas || !last) return;
      e.preventDefault();

      const pt = getPointerPosition(e);
      const midX = (last.x + pt.x) / 2;
      const midY = (last.y + pt.y) / 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = computeLineWidth(e);
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#000000';
      } else if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.16;
        ctx.strokeStyle = inkColor;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = tool === 'brush' ? 0.88 : 1;
        ctx.strokeStyle = inkColor;
      }

      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.quadraticCurveTo(last.x, last.y, midX, midY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();

      lastPointRef.current = pt;
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      lastPointRef.current = null;
      const canvas = canvasRef.current;
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      commitSnapshot();
    };

    const backingClass =
      paperStyle === 'dotted'
        ? 'paper-backing-dotted'
        : paperStyle === 'lined'
          ? 'paper-backing-lined'
          : 'paper-backing-blank';

    const innerContent = (
      <section
        aria-label="Tablet doodle and sketch page"
        className={`flex flex-col h-full bg-[#FBF8F4] ${
          expanded
            ? 'fixed inset-0 z-50 px-4 py-4 sm:px-8 sm:py-6'
            : 'px-6 py-7 sm:px-9 sm:py-9 lg:px-10 lg:py-10 journal-gutter-right'
        }`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[#D8CCC0] pb-4 flex-wrap">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#3A241A]">
              Sketch &amp; Doodle
            </h2>
            <p className="font-body text-xs italic text-[#785B4C] mt-0.5">
              Draw with stylus, pencil, or touch — saved automatically
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Paper Backing Selector */}
            <div
              className="flex items-center p-1 bg-[#EAE1D4] rounded-md"
              role="group"
              aria-label="Paper backing style"
            >
              {PAPER_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onPaperStyleChange(style.id)}
                  className={`min-h-[36px] px-2.5 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                    paperStyle === style.id
                      ? 'bg-[#FBF8F4] text-[#3A241A] font-medium'
                      : 'text-[#5C3F31] hover:text-[#3A241A]'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? 'Exit fullscreen sketch mode' : 'Expand sketch canvas'}
              title={expanded ? 'Return to spread' : 'Expand for tablet drawing'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] rounded-md transition-colors cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Drawing Toolbar (Touch-Friendly >=44px hitboxes) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6DDD1]">
          {/* Tool Buttons */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Drawing tools">
            {(
              [
                { id: 'pen', label: 'Fine Pen', Icon: PenTool },
                { id: 'brush', label: 'Brush', Icon: Brush },
                { id: 'highlighter', label: 'Highlighter', Icon: Highlighter },
                { id: 'eraser', label: 'Eraser', Icon: Eraser },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = tool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTool(id)}
                  title={label}
                  aria-label={label}
                  aria-pressed={active}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3A241A] text-[#FBF8F4] border-[#3A241A]'
                      : 'bg-[#FBF8F4] text-[#5C3F31] border-[#D8CCC0] hover:bg-[#EAE1D4]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Ink Color Swatches */}
          <div className="flex items-center gap-2" role="group" aria-label="Ink colors">
            {INK_SWATCHES.map((swatch) => {
              const active = inkColor === swatch.hex && tool !== 'eraser';
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => {
                    setInkColor(swatch.hex);
                    if (tool === 'eraser') setTool('pen');
                  }}
                  title={swatch.label}
                  aria-label={swatch.label}
                  aria-pressed={active}
                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full cursor-pointer transition-transform ${
                    active ? 'ring-2 ring-[#A68145] ring-offset-2 ring-offset-[#FBF8F4] scale-105' : 'hover:scale-105'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-[#3A241A]/20"
                    style={{ backgroundColor: swatch.hex }}
                  />
                </button>
              );
            })}
          </div>

          {/* Undo / Redo / Clear */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!historyMeta.canUndo}
              aria-label="Undo last stroke"
              title="Undo"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!historyMeta.canRedo}
              aria-label="Redo stroke"
              title="Redo"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1 pl-1">
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[44px] px-3 text-xs font-medium bg-[#3A241A] text-[#FBF8F4] rounded-md cursor-pointer whitespace-nowrap"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[44px] px-2.5 text-xs text-[#5C3F31] hover:text-[#3A241A] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={!historyMeta.hasArt}
                aria-label="Clear doodle page"
                title="Clear canvas"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-[#D8CCC0] text-[#5C3F31] hover:text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Stroke Width Row */}
        <div className="mt-3 flex items-center justify-between gap-4">
          <label
            htmlFor={`stroke-size-${expanded ? 'full' : 'inline'}`}
            className="font-body text-xs text-[#785B4C] flex items-center gap-3 flex-1 max-w-xs"
          >
            <span className="whitespace-nowrap">Stroke width</span>
            <input
              id={`stroke-size-${expanded ? 'full' : 'inline'}`}
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={strokeSize}
              onChange={(e) => setStrokeSize(Number(e.target.value))}
              className="flex-1 accent-[#A68145] cursor-pointer h-2"
            />
            <span className="tabular-nums text-[#3A241A] w-6 text-right">{strokeSize}</span>
          </label>

          <span className="text-xs italic text-[#8A6E5E] hidden sm:inline">
            {tool === 'eraser' ? 'Eraser active' : `${tool.charAt(0).toUpperCase() + tool.slice(1)} ink`}
          </span>
        </div>

        {/* Tactile Drawing Canvas */}
        <div
          ref={containerRef}
          className={`relative mt-4 flex-1 rounded-lg border border-[#D8CCC0] overflow-hidden ${backingClass} ${
            expanded ? 'min-h-[420px]' : 'min-h-[380px] lg:min-h-[520px]'
          }`}
        >
          {!historyMeta.hasArt && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6 select-none">
              <p className="font-display text-xl italic text-[#A38B7C]">
                A quiet margin for hand lettering, symbols, or prayers
              </p>
              <p className="font-body text-xs text-[#B39D8E] mt-1.5">
                Start sketching here with your stylus or finger
              </p>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative z-10 w-full h-full block touch-none select-none cursor-crosshair"
            aria-label="Interactive prayer journal drawing canvas"
          />
        </div>

        <footer className="mt-4 flex items-center justify-between text-xs text-[#8A6E5E]">
          <span>Included automatically in PDF export</span>
          <span className="tabular-nums">{expanded ? 'Fullscreen Sketch' : 'Margin Page'}</span>
        </footer>
      </section>
    );

    return innerContent;
  },
);
