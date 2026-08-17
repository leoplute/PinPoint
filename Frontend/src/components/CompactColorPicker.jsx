// CompactColorPicker.jsx
import React, { useState } from 'react';

const CompactColorPicker = ({ onChange }) => {
  const [hue, setHue] = useState(0);
  const [saturation, setSaturation] = useState(100);
  const [value, setValue] = useState(100);

  const hsvToHex = (h, s, v) => {
    s /= 100; v /= 100;
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r, g, b;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  const currentHex = hsvToHex(hue, saturation, value);

  const handleSquareMouseDown = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const update = (clientX, clientY) => {
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const y = Math.max(0, Math.min(clientY - rect.top, rect.height));
      const newS = (x / rect.width) * 100;
      const newV = 100 - (y / rect.height) * 100;
      setSaturation(newS);
      setValue(newV);
      onChange(hsvToHex(hue, newS, newV));
    };
    update(e.clientX, e.clientY);
    const onMove = (me) => update(me.clientX, me.clientY);
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const handleHueMouseDown = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const update = (clientX) => {
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const newH = (x / rect.width) * 360;
      setHue(newH);
      onChange(hsvToHex(newH, saturation, value));
    };
    update(e.clientX);
    const onMove = (me) => update(me.clientX);
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  return (
    <div className="space-y-2">
      {/* color square */}
      <div
        className="relative w-full rounded-lg overflow-hidden border border-slate-200 cursor-crosshair"
        style={{
          height: '120px',
          background: `linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, hsl(${hue}, 100%, 50%))`
        }}
        onMouseDown={handleSquareMouseDown}
      >
        <div
          className="absolute w-3 h-3 border-2 border-white rounded-full shadow-lg pointer-events-none"
          style={{ left: `${saturation}%`, top: `${100 - value}%`, transform: 'translate(-50%, -50%)' }}
        />
      </div>

      {/* hue bar */}
      <div
        className="relative w-full h-5 rounded-lg overflow-hidden border border-slate-200 cursor-pointer"
        style={{ background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)' }}
        onMouseDown={handleHueMouseDown}
      >
        <div
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg pointer-events-none"
          style={{ left: `${(hue / 360) * 100}%`, transform: 'translateX(-50%)' }}
        />
      </div>

      {/* preview + hex + reset */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded border border-slate-200 flex-shrink-0" style={{ backgroundColor: currentHex }} />
        <span className="text-xs font-mono text-slate-600">{currentHex}</span>
        <button
          onClick={() => { setHue(0); setSaturation(0); setValue(0); onChange('#000000'); }}
          className="ml-auto text-xs text-slate-400 hover:text-slate-600 underline"
        >
          Reset
        </button>
      </div>
    </div>
  );
};

export default CompactColorPicker;