// ElementsTab.jsx
import React, { useState, useEffect, useRef } from 'react';
import CompactColorPicker from './CompactColorPicker';

const PRESET_ELEMENTS = [
  { id: 'chest_pocket', name: 'Chest Pocket', src: '/elements/basic_pocket.png', defaultSize: 0.4 },
  { id: 'jean_back_pocket', name: 'Jean Pocket', src: '/elements/jean_back_pocket.png', defaultSize: 0.35 },
  { id: 'plain_zipper', name: 'Zipper', src: '/elements/zipper.png', defaultSize: 0.7 },
  { id: 'button', name: 'Button', src: '/elements/button.png', defaultSize: 0.06 },
  { id: 'denim_patch', name: 'Denim Patch', src: '/elements/denim_patch.png', defaultSize: 0.3 },
  { id: 'jean_rip', name: 'Jean Rip', src: '/elements/jean_rip.png', defaultSize: 0.25 },
  { id: 'seam_line', name: 'Ladder Seam', src: '/elements/seam_line.png', defaultSize: 0.1 },
  { id: 'overlocl_stich', name: 'Overlock Stitch', src: '/elements/overlock_stitch.png', defaultSize: 0.15 },
  { id: 'drawstring', name: 'Drawstring', src: '/elements/drawstring.png', defaultSize: 0.5 },
  { id: 'belt_buckle', name: 'Belt Buckle', src: '/elements/belt_buckle.jpeg', defaultSize: 0.15 },
];

const generateShape = (type) => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(255,255,255,1)';

  if (type === 'rectangle') {
    ctx.fillRect(20, 60, 216, 136);

  } else if (type === 'square') {
    ctx.fillRect(28, 28, 200, 200);

  } else if (type === 'circle') {
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fill();

  } else if (type === 'ring') {
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.arc(128, 128, 68, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

  } else if (type === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(128, 20);
    ctx.lineTo(236, 236);
    ctx.lineTo(20, 236);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'triangle_down') {
    ctx.beginPath();
    ctx.moveTo(128, 236);
    ctx.lineTo(236, 20);
    ctx.lineTo(20, 20);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(128, 10);
    ctx.lineTo(246, 128);
    ctx.lineTo(128, 246);
    ctx.lineTo(10, 128);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'pentagon') {
    const sides = 5, r = 110, cx = 128, cy = 128;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI / sides) - Math.PI / 2;
      i === 0 ? ctx.moveTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
              : ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fill();

  } else if (type === 'hexagon') {
    const sides = 6, r = 110, cx = 128, cy = 128;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI / sides) - Math.PI / 2;
      i === 0 ? ctx.moveTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
              : ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fill();

  } else if (type === 'octagon') {
    const sides = 8, r = 110, cx = 128, cy = 128;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * Math.PI / sides) - Math.PI / 2;
      i === 0 ? ctx.moveTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
              : ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fill();

  } else if (type === 'line') {
    ctx.fillRect(20, 112, 216, 32);

  } else if (type === 'line_thin') {
    ctx.fillRect(20, 120, 216, 16);

  } else if (type === 'cross') {
    ctx.fillRect(96, 20, 64, 216);
    ctx.fillRect(20, 96, 216, 64);

  } else if (type === 'x_shape') {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-32, -108, 64, 216);
    ctx.fillRect(-108, -32, 216, 64);
    ctx.restore();

  } else if (type === 'stripe') {
    for (let y = 16; y < 256; y += 48) {
      ctx.fillRect(0, y, 256, 24);
    }

  } else if (type === 'stripe_vertical') {
    for (let x = 16; x < 256; x += 48) {
      ctx.fillRect(x, 0, 24, 256);
    }

  } else if (type === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(20, 60);
    ctx.lineTo(128, 180);
    ctx.lineTo(236, 60);
    ctx.lineTo(200, 60);
    ctx.lineTo(128, 148);
    ctx.lineTo(56, 60);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'arrow_right') {
    ctx.beginPath();
    ctx.moveTo(20, 88);
    ctx.lineTo(160, 88);
    ctx.lineTo(160, 40);
    ctx.lineTo(236, 128);
    ctx.lineTo(160, 216);
    ctx.lineTo(160, 168);
    ctx.lineTo(20, 168);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'heart') {
    const x = 128, y = 128, s = 100;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x, y, x - s, y, x - s, y - s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.85, x, y - s * 0.85, x, y - s * 0.35);
    ctx.bezierCurveTo(x, y - s * 0.85, x + s, y - s * 0.85, x + s, y - s * 0.35);
    ctx.bezierCurveTo(x + s, y, x, y, x, y + s * 0.35);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'star') {
    const cx = 128, cy = 128, spikes = 5, outerR = 110, innerR = 45;
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'star6') {
    const cx = 128, cy = 128, spikes = 6, outerR = 110, innerR = 55;
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'star8') {
    const cx = 128, cy = 128, spikes = 8, outerR = 110, innerR = 50;
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'crescent') {
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(168, 108, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

  } else if (type === 'parallelogram') {
    ctx.beginPath();
    ctx.moveTo(60, 60);
    ctx.lineTo(236, 60);
    ctx.lineTo(196, 196);
    ctx.lineTo(20, 196);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'trapezoid') {
    ctx.beginPath();
    ctx.moveTo(56, 60);
    ctx.lineTo(200, 60);
    ctx.lineTo(236, 196);
    ctx.lineTo(20, 196);
    ctx.closePath();
    ctx.fill();

  } else if (type === 'rounded_rect') {
    const r = 30;
    ctx.beginPath();
    ctx.moveTo(20 + r, 60);
    ctx.lineTo(236 - r, 60);
    ctx.quadraticCurveTo(236, 60, 236, 60 + r);
    ctx.lineTo(236, 196 - r);
    ctx.quadraticCurveTo(236, 196, 236 - r, 196);
    ctx.lineTo(20 + r, 196);
    ctx.quadraticCurveTo(20, 196, 20, 196 - r);
    ctx.lineTo(20, 60 + r);
    ctx.quadraticCurveTo(20, 60, 20 + r, 60);
    ctx.closePath();
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
};

const SHAPES = [
  { id: 'rectangle',       name: 'Rectangle',      defaultSize: 0.4  },
  { id: 'square',          name: 'Square',          defaultSize: 0.35 },
  { id: 'rounded_rect',    name: 'Rounded Rect',    defaultSize: 0.4  },
  { id: 'circle',          name: 'Circle',          defaultSize: 0.35 },
  { id: 'ring',            name: 'Ring',            defaultSize: 0.35 },
  { id: 'triangle',        name: 'Triangle Up',     defaultSize: 0.35 },
  { id: 'triangle_down',   name: 'Triangle Down',   defaultSize: 0.35 },
  { id: 'diamond',         name: 'Diamond',         defaultSize: 0.35 },
  { id: 'pentagon',        name: 'Pentagon',        defaultSize: 0.35 },
  { id: 'hexagon',         name: 'Hexagon',         defaultSize: 0.35 },
  { id: 'octagon',         name: 'Octagon',         defaultSize: 0.35 },
  { id: 'parallelogram',   name: 'Parallelogram',   defaultSize: 0.4  },
  { id: 'trapezoid',       name: 'Trapezoid',       defaultSize: 0.4  },
  { id: 'line',            name: 'Line',            defaultSize: 0.5  },
  { id: 'line_thin',       name: 'Line Thin',       defaultSize: 0.5  },
  { id: 'cross',           name: 'Cross',           defaultSize: 0.35 },
  { id: 'x_shape',         name: 'X Shape',         defaultSize: 0.35 },
  { id: 'chevron',         name: 'Chevron',         defaultSize: 0.4  },
  { id: 'arrow_right',     name: 'Arrow',           defaultSize: 0.4  },
  { id: 'stripe',          name: 'Stripes H',       defaultSize: 0.5  },
  { id: 'stripe_vertical', name: 'Stripes V',       defaultSize: 0.5  },
  { id: 'heart',           name: 'Heart',           defaultSize: 0.35 },
  { id: 'star',            name: 'Star 5pt',        defaultSize: 0.3  },
  { id: 'star6',           name: 'Star 6pt',        defaultSize: 0.3  },
  { id: 'star8',           name: 'Star 8pt',        defaultSize: 0.3  },
  { id: 'crescent',        name: 'Crescent',        defaultSize: 0.35 },
];

const SHAPE_SRCS = Object.fromEntries(SHAPES.map(s => [s.id, generateShape(s.id)]));

const dataUrlToFile = async (dataUrl) => {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], 'shape.png', { type: 'image/png' });
};

const ElementsTab = ({
  onElementSelect,
  placingElement,
  onCancelPlacement,
  selectedLogo,
  logoScaleUI,
  setLogoScaleUI,
  logoRotationUI,
  setLogoRotationUI,
  isDraggingLogo,
  onDeleteLogo,
  onResizeLogo,
  onRotateLogo,
  onColorElement,
}) => {
  const [elementsOpen, setElementsOpen] = useState(true);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [rotationInput, setRotationInput] = useState('');

  // ── ref on the top of the panel so we can scroll to it on selection ──
  const topRef = useRef(null);

  // ── scroll to top of panel when an element becomes selected ──
  useEffect(() => {
    if (selectedLogo && topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedLogo]);

  const handleShapeSelect = async (shape) => {
    const file = await dataUrlToFile(SHAPE_SRCS[shape.id]);
    onElementSelect(null, shape.defaultSize, file);
  };

  const handleRotationInputCommit = () => {
    const parsed = parseInt(rotationInput, 10);
    if (!isNaN(parsed)) {
      const clamped = Math.min(360, Math.max(0, parsed));
      setLogoRotationUI(clamped);
      onRotateLogo(clamped);
    }
    setRotationInput('');
  };

  return (
    // ── topRef sits at the very top so scrollIntoView lands at the header ──
    <div ref={topRef} className="p-6 space-y-6">
      {/* header */}
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">Design Elements</h2>
        <p className="text-sm text-slate-500 mt-1">Add details and shapes to your design</p>
      </div>

      {/* placing instructions */}
      {placingElement && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">!</span>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-blue-900 mb-1">Ready to Place</h4>
              <p className="text-sm text-blue-700">Click anywhere on the 3D model to place it.</p>
            </div>
          </div>
          <button
            onClick={onCancelPlacement}
            className="w-full px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg border border-slate-300 transition-colors"
          >
            Cancel Placement
          </button>
        </div>
      )}

      {/* selected element controls */}
      {!placingElement && selectedLogo && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">✓</span>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-green-900 mb-1">Element Selected</h4>
              <p className="text-sm text-green-700">Edit using the controls below.</p>
            </div>
          </div>

          {/* move instruction */}
          <div className="bg-white/60 border border-green-300 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-4 h-4 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span className="text-sm font-semibold text-green-900">Move Element</span>
            </div>
            <p className="text-xs text-green-700">
              {isDraggingLogo ? 'Dragging... move your mouse to reposition' : 'Click and drag the element on the 3D model to move it'}
            </p>
          </div>

          {/* size slider */}
          <div className="space-y-2">
            <label className="flex items-center justify-between text-sm font-medium text-slate-700">
              <span>Size</span>
              <span className="text-xs text-slate-500">{logoScaleUI?.toFixed(2) ?? '1.00'}x</span>
            </label>
            <input
              type="range" min="0.5" max="3.0" step="0.1"
              value={logoScaleUI ?? 1.0}
              onChange={(e) => { const v = parseFloat(e.target.value); setLogoScaleUI(v); onResizeLogo(v); }}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
            <div className="flex justify-between text-xs text-slate-500"><span>0.5x</span><span>3.0x</span></div>
          </div>

          {/* rotation slider + exact input */}
          <div className="space-y-2">
            <label className="flex items-center justify-between text-sm font-medium text-slate-700">
              <span>Rotation</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0" max="360"
                  placeholder={`${logoRotationUI ?? 0}`}
                  value={rotationInput}
                  onChange={(e) => setRotationInput(e.target.value)}
                  onBlur={handleRotationInputCommit}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleRotationInputCommit(); }}
                  className="w-14 px-1 py-0.5 text-xs text-center border border-slate-300 rounded bg-white"
                />
                <span className="text-xs text-slate-500">°</span>
              </div>
            </label>
            <input
              type="range" min="0" max="360" step="1"
              value={logoRotationUI ?? 0}
              onChange={(e) => { const v = parseFloat(e.target.value); setLogoRotationUI(v); onRotateLogo(v); }}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
            <div className="flex justify-between text-xs text-slate-500"><span>0°</span><span>360°</span></div>
          </div>

          {/* compact color picker */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Tint Color</label>
            <CompactColorPicker onChange={onColorElement} />
          </div>

          <button
            onClick={onDeleteLogo}
            className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Delete Element
          </button>
        </div>
      )}

      {!placingElement && !selectedLogo && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <p className="text-sm text-slate-600">Click an element or shape to place it, or click a placed item to select it.</p>
        </div>
      )}

      {/* clothing elements dropdown */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <button
          onClick={() => setElementsOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors"
        >
          <span className="text-sm font-semibold text-slate-900">Clothing Elements</span>
          <svg className={`w-4 h-4 text-slate-500 transition-transform ${elementsOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {elementsOpen && (
          <div className="p-3 grid grid-cols-2 gap-3">
            {PRESET_ELEMENTS.map((el) => (
              <button
                key={el.id}
                onClick={() => onElementSelect(el.src, el.defaultSize, null)}
                className="flex flex-col items-center gap-2 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors"
              >
                <img src={el.src} alt={el.name} className="w-16 h-16 object-contain" />
                <span className="text-xs text-slate-600 font-medium">{el.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* shapes dropdown */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <button
          onClick={() => setShapesOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors"
        >
          <span className="text-sm font-semibold text-slate-900">Shapes</span>
          <svg className={`w-4 h-4 text-slate-500 transition-transform ${shapesOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {shapesOpen && (
          <div className="p-3 grid grid-cols-2 gap-3">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                onClick={() => handleShapeSelect(shape)}
                className="flex flex-col items-center gap-2 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors"
              >
                <img src={SHAPE_SRCS[shape.id]} alt={shape.name} className="w-16 h-16 object-contain" />
                <span className="text-xs text-slate-600 font-medium">{shape.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ElementsTab;