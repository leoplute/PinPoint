import { useState, useRef, useEffect } from "react";
import NavBar from "../components/NavBar";

export default function TechPack() {

  useEffect(() => {
    document.title = "Tech Pack - PinPoint";
  }, []);

  const [activeField, setActiveField] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [sketchImages, setSketchImages] = useState(() => {
    try {
      const saved = localStorage.getItem("techPackSketches");
      return saved ? JSON.parse(saved) : { front: null, back: null };
    } catch {
      return { front: null, back: null };
    }
  });

  // ── NEW: track natural image heights so sketch section resizes dynamically ──
  const [sketchHeights, setSketchHeights] = useState({ front: 0, back: 0 });

  useEffect(() => {
    localStorage.setItem("techPackSketches", JSON.stringify({
      front: sketchImages.front ? { preview: sketchImages.front.preview } : null,
      back: sketchImages.back ? { preview: sketchImages.back.preview } : null,
    }));
  }, [sketchImages]);

  const handleSketchUpload = (view, file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => setSketchImages(prev => ({ ...prev, [view]: { file, preview: e.target.result } }));
    reader.readAsDataURL(file);
  };

  const removeSketch = (view) => {
    setSketchImages(prev => ({ ...prev, [view]: null }));
    // ── NEW: reset tracked height when image removed ──
    setSketchHeights(prev => ({ ...prev, [view]: 0 }));
  };

  const defaultTechPackData = {
    productName: "",
    brandName: "",
    productType: "",
    primaryColor: "",
    accentColors: "",
    material: "",
    weight: "",
    finishTexture: "",
    printMethod: "",
    specialFeatures: "",
    measurements: "",
    sizes: "",
    sampleQuantity: "",
    orderQuantity: "",
    targetPrice: "",
    description: "",
    specialInstructions: "",
  };

  const [techPackData, setTechPackData] = useState(() => {
    try {
      const saved = localStorage.getItem("techPackData");
      return saved ? { ...defaultTechPackData, ...JSON.parse(saved) } : defaultTechPackData;
    } catch {
      return defaultTechPackData;
    }
  });

  useEffect(() => {
    localStorage.setItem("techPackData", JSON.stringify(techPackData));
  }, [techPackData]);

  const clearTechPack = () => {
    setTechPackData(defaultTechPackData);
    setSketchImages({ front: null, back: null });
    setSketchHeights({ front: 0, back: 0 }); // ── NEW: reset heights on full clear ──
    localStorage.removeItem("techPackData");
    localStorage.removeItem("techPackSketches");
  };

  const updateField = (field, value) => {
    setTechPackData(prev => ({ ...prev, [field]: value }));
  };

  const handleFieldClick = (fieldName) => {
    setActiveField(fieldName);
  };

  const handleExport = async() => {
    setIsExporting(true);

    try {
      const formData = new FormData();
      formData.append('data', JSON.stringify(techPackData));
      if (sketchImages.front?.file) formData.append('frontSketch', sketchImages.front.file);
      if (sketchImages.back?.file) formData.append('backSketch', sketchImages.back.file);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/techpack/generate`, {
        method: "POST",
        body: formData
      });

      if(!response.ok){
        throw new Error('Failed to generate tech pack')
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${techPackData.productName || 'techpack'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error generating tech pack:', error);
      alert('Failed to export tech pack. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // ── NEW: section height = tallest uploaded image, minimum 200px ──
  const sketchSectionHeight = Math.max(200, sketchHeights.front, sketchHeights.back);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <NavBar />
      
      {/* ===================== DESKTOP LAYOUT (unchanged) ===================== */}
      <div className="hidden md:flex ml-[245px] flex-1 flex-col p-1 overflow-hidden">
        
        <div 
          id="tech-pack-document"
          className="flex-1 bg-white shadow-2xl border-4 border-black flex flex-col"
        >
          
          {/* Header section */}
          <div className="border-b-4 border-black grid grid-cols-2 h-14">
            <div className="border-r-4 border-black flex items-center justify-center bg-black text-white relative">
              <h1 className="text-xl font-bold tracking-widest">TECH PACK</h1>
              <button
                onClick={clearTechPack}
                title="Clear all fields"
                className="absolute left-3 text-gray-400 hover:text-white transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
            
            <div className="grid grid-cols-2">
              <div className="border-r-4 border-black grid grid-cols-5">
                <div className="col-span-2 bg-gray-100 border-r-2 border-black flex items-center px-3">
                  <span className="text-xs font-bold">BRAND</span>
                </div>
                <div className="col-span-3 flex items-center px-3">
                  <GridInput
                    value={techPackData.brandName}
                    isActive={activeField === 'brandName'}
                    onClick={() => handleFieldClick('brandName')}
                    onChange={(val) => updateField('brandName', val)}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-5">
                <div className="col-span-2 bg-gray-100 border-r-2 border-black flex items-center px-3">
                  <span className="text-xs font-bold">STYLE NAME</span>
                </div>
                <div className="col-span-3 flex items-center px-3">
                  <GridInput
                    value={techPackData.productName}
                    isActive={activeField === 'productName'}
                    onClick={() => handleFieldClick('productName')}
                    onChange={(val) => updateField('productName', val)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Main content grid */}
          <div className="flex-1 grid grid-cols-2 border-b-4 border-black min-h-0">
            
            <div className="border-r-4 border-black flex flex-col">
              <div className="bg-gray-100 border-b-4 border-black px-4 py-2">
                <h2 className="text-sm font-bold tracking-wide">TECHNICAL SKETCHES</h2>
              </div>
              <div className="flex-1 grid grid-cols-2">
                <div className="border-r-2 border-black bg-gray-50 flex flex-col items-center justify-center p-3">
                  <SketchUploadZone
                    label="FRONT VIEW"
                    image={sketchImages.front}
                    onUpload={(file) => handleSketchUpload('front', file)}
                    onRemove={() => removeSketch('front')}
                  />
                </div>
                <div className="bg-gray-50 flex flex-col items-center justify-center p-3">
                  <SketchUploadZone
                    label="BACK VIEW"
                    image={sketchImages.back}
                    onUpload={(file) => handleSketchUpload('back', file)}
                    onRemove={() => removeSketch('back')}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col">
              <div className="bg-gray-100 border-b-4 border-black px-4 py-2">
                <h2 className="text-sm font-bold tracking-wide">SPECIFICATIONS</h2>
              </div>
              
              <div className="flex-1 overflow-auto">
                <SpecGridRow label="Product Type" value={techPackData.productType} isActive={activeField === 'productType'} onClick={() => handleFieldClick('productType')} onChange={(val) => updateField('productType', val)} />
                <SpecGridRow label="Primary Color" value={techPackData.primaryColor} isActive={activeField === 'primaryColor'} onClick={() => handleFieldClick('primaryColor')} onChange={(val) => updateField('primaryColor', val)} />
                <SpecGridRow label="* Accent Color(s)" value={techPackData.accentColors} isActive={activeField === 'accentColors'} onClick={() => handleFieldClick('accentColors')} onChange={(val) => updateField('accentColors', val)} />
                <SpecGridRow label="Material" value={techPackData.material} isActive={activeField === 'material'} onClick={() => handleFieldClick('material')} onChange={(val) => updateField('material', val)} />
                <SpecGridRow label="Weight" value={techPackData.weight} isActive={activeField === 'weight'} onClick={() => handleFieldClick('weight')} onChange={(val) => updateField('weight', val)} />
                <SpecGridRow label="Finish/Texture" value={techPackData.finishTexture} isActive={activeField === 'finishTexture'} onClick={() => handleFieldClick('finishTexture')} onChange={(val) => updateField('finishTexture', val)} />
                <SpecGridRow label="Print Method" value={techPackData.printMethod} isActive={activeField === 'printMethod'} onClick={() => handleFieldClick('printMethod')} onChange={(val) => updateField('printMethod', val)} />
                <SpecGridRow label="Special Features" value={techPackData.specialFeatures} isActive={activeField === 'specialFeatures'} onClick={() => handleFieldClick('specialFeatures')} onChange={(val) => updateField('specialFeatures', val)} />
                <SpecGridRow label="Measurements" value={techPackData.measurements} isActive={activeField === 'measurements'} onClick={() => handleFieldClick('measurements')} onChange={(val) => updateField('measurements', val)} />
                <SpecGridRow label="Sizes" value={techPackData.sizes} isActive={activeField === 'sizes'} onClick={() => handleFieldClick('sizes')} onChange={(val) => updateField('sizes', val)} />
                <SpecGridRow label="Sample Quantity" value={techPackData.sampleQuantity} isActive={activeField === 'sampleQuantity'} onClick={() => handleFieldClick('sampleQuantity')} onChange={(val) => updateField('sampleQuantity', val)} />
                <SpecGridRow label="Order Quantity" value={techPackData.orderQuantity} isActive={activeField === 'orderQuantity'} onClick={() => handleFieldClick('orderQuantity')} onChange={(val) => updateField('orderQuantity', val)} />
                <SpecGridRow label="Target Price" value={techPackData.targetPrice} isActive={activeField === 'targetPrice'} onClick={() => handleFieldClick('targetPrice')} onChange={(val) => updateField('targetPrice', val)} />
              </div>
            </div>
          </div>

          {/* Bottom section */}
          <div className="grid grid-cols-2 h-28">
            <div className="border-r-4 border-black flex flex-col">
              <div className="bg-gray-100 border-b-2 border-black px-4 py-1">
                <h3 className="text-xs font-bold tracking-wide">DESCRIPTION</h3>
              </div>
              <div className="flex-1 p-2">
                <GridTextArea value={techPackData.description} isActive={activeField === 'description'} onClick={() => handleFieldClick('description')} onChange={(val) => updateField('description', val)} />
              </div>
            </div>
            
            <div className="flex flex-col">
              <div className="bg-gray-100 border-b-2 border-black px-4 py-1">
                <h3 className="text-xs font-bold tracking-wide">SPECIAL INSTRUCTIONS</h3>
              </div>
              <div className="flex-1 p-2">
                <GridTextArea value={techPackData.specialInstructions} isActive={activeField === 'specialInstructions'} onClick={() => handleFieldClick('specialInstructions')} onChange={(val) => updateField('specialInstructions', val)} />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop bottom bar */}
        <div className="bg-white border-4 border-t-0 border-black flex items-center mt-0" style={{ height: '64px', minHeight: '64px', maxHeight: '64px' }}>
          <div className="flex-1 min-w-0 flex items-center h-full overflow-hidden">
            {activeField && (
              <div
                className="flex items-center gap-3 px-4 h-full overflow-x-auto"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                <ContextualToolbar
                  activeField={activeField}
                  currentValue={techPackData[activeField]}
                  onSelect={(value) => {
                    updateField(activeField, value);
                    setActiveField(null);
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex-shrink-0 border-l-4 border-black h-full flex items-center px-4 bg-white">
            <button 
              disabled={isExporting}
              onClick={handleExport}
              className="px-8 py-2 bg-black text-white font-bold text-sm tracking-widest hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? 'EXPORTING...' : 'EXPORT'}
            </button>
          </div>
        </div>
      </div>

      {/* ===================== MOBILE LAYOUT ===================== */}
      <div className="flex md:hidden flex-1 flex-col overflow-hidden bg-gray-100">

        {/* 
          FIX 1 — scroll area padded enough to clear both the export bar (~56px)
          and the NavBar (~65px), plus a little breathing room = pb-48
        */}
        <div className="flex-1 overflow-y-auto pb-48">

          {/* Mobile sticky header */}
          <div className="bg-black text-white flex items-center justify-between px-4 py-3 sticky top-0 z-10">
            <h1 className="text-base font-bold tracking-widest">TECH PACK</h1>
            <button onClick={clearTechPack} title="Clear all fields" className="text-gray-400 hover:text-white transition p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>

          {/* Brand + Style Name */}
          <div className="bg-white border-b-2 border-black">
            <MobileField label="BRAND" value={techPackData.brandName} isActive={activeField === 'brandName'} onClick={() => handleFieldClick('brandName')} onChange={(val) => updateField('brandName', val)} />
            <MobileField label="STYLE NAME" value={techPackData.productName} isActive={activeField === 'productName'} onClick={() => handleFieldClick('productName')} onChange={(val) => updateField('productName', val)} noBorder />
          </div>

          {/* Technical Sketches */}
          <div className="bg-white mt-3 border-t-2 border-b-2 border-black">
            <div className="bg-gray-100 border-b-2 border-black px-4 py-2">
              <h2 className="text-xs font-bold tracking-widest">TECHNICAL SKETCHES</h2>
            </div>
            {/* 
              FIX 2 — height driven by sketchSectionHeight (tallest image naturalHeight,
              min 200px). Images report their height via onImageLoad callback.
            */}
            <div
              className="grid grid-cols-2 divide-x-2 divide-black"
              style={{ height: `${sketchSectionHeight}px` }}
            >
              <div className="p-2 bg-gray-50">
                <SketchUploadZone
                  label="FRONT VIEW"
                  image={sketchImages.front}
                  onUpload={(file) => handleSketchUpload('front', file)}
                  onRemove={() => removeSketch('front')}
                  onImageLoad={(h) => setSketchHeights(prev => ({ ...prev, front: h }))}
                />
              </div>
              <div className="p-2 bg-gray-50">
                <SketchUploadZone
                  label="BACK VIEW"
                  image={sketchImages.back}
                  onUpload={(file) => handleSketchUpload('back', file)}
                  onRemove={() => removeSketch('back')}
                  onImageLoad={(h) => setSketchHeights(prev => ({ ...prev, back: h }))}
                />
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="bg-white mt-3 border-t-2 border-b-2 border-black">
            <div className="bg-gray-100 border-b-2 border-black px-4 py-2">
              <h2 className="text-xs font-bold tracking-widest">SPECIFICATIONS</h2>
            </div>
            <MobileField label="Product Type" value={techPackData.productType} isActive={activeField === 'productType'} onClick={() => handleFieldClick('productType')} onChange={(val) => updateField('productType', val)} />
            <MobileField label="Primary Color" value={techPackData.primaryColor} isActive={activeField === 'primaryColor'} onClick={() => handleFieldClick('primaryColor')} onChange={(val) => updateField('primaryColor', val)} />
            <MobileField label="Accent Color(s)" value={techPackData.accentColors} isActive={activeField === 'accentColors'} onClick={() => handleFieldClick('accentColors')} onChange={(val) => updateField('accentColors', val)} />
            <MobileField label="Material" value={techPackData.material} isActive={activeField === 'material'} onClick={() => handleFieldClick('material')} onChange={(val) => updateField('material', val)} />
            <MobileField label="Weight" value={techPackData.weight} isActive={activeField === 'weight'} onClick={() => handleFieldClick('weight')} onChange={(val) => updateField('weight', val)} />
            <MobileField label="Finish/Texture" value={techPackData.finishTexture} isActive={activeField === 'finishTexture'} onClick={() => handleFieldClick('finishTexture')} onChange={(val) => updateField('finishTexture', val)} />
            <MobileField label="Print Method" value={techPackData.printMethod} isActive={activeField === 'printMethod'} onClick={() => handleFieldClick('printMethod')} onChange={(val) => updateField('printMethod', val)} />
            <MobileField label="Special Features" value={techPackData.specialFeatures} isActive={activeField === 'specialFeatures'} onClick={() => handleFieldClick('specialFeatures')} onChange={(val) => updateField('specialFeatures', val)} />
            <MobileField label="Measurements" value={techPackData.measurements} isActive={activeField === 'measurements'} onClick={() => handleFieldClick('measurements')} onChange={(val) => updateField('measurements', val)} />
            <MobileField label="Sizes" value={techPackData.sizes} isActive={activeField === 'sizes'} onClick={() => handleFieldClick('sizes')} onChange={(val) => updateField('sizes', val)} />
            <MobileField label="Sample Quantity" value={techPackData.sampleQuantity} isActive={activeField === 'sampleQuantity'} onClick={() => handleFieldClick('sampleQuantity')} onChange={(val) => updateField('sampleQuantity', val)} />
            <MobileField label="Order Quantity" value={techPackData.orderQuantity} isActive={activeField === 'orderQuantity'} onClick={() => handleFieldClick('orderQuantity')} onChange={(val) => updateField('orderQuantity', val)} />
            <MobileField label="Target Price" value={techPackData.targetPrice} isActive={activeField === 'targetPrice'} onClick={() => handleFieldClick('targetPrice')} onChange={(val) => updateField('targetPrice', val)} noBorder />
          </div>

          {/* Description */}
          <div className="bg-white mt-3 border-t-2 border-b-2 border-black">
            <div className="bg-gray-100 border-b-2 border-black px-4 py-2">
              <h2 className="text-xs font-bold tracking-widest">DESCRIPTION</h2>
            </div>
            <div className="p-3">
              <textarea value={techPackData.description} onClick={() => handleFieldClick('description')} onChange={(e) => updateField('description', e.target.value)} rows={4} placeholder="Describe your product..." className="w-full text-sm bg-transparent outline-none resize-none text-gray-700 placeholder-gray-300" style={{ caretColor: 'black' }} />
            </div>
          </div>

          {/* Special Instructions */}
          <div className="bg-white mt-3 border-t-2 border-b-2 border-black">
            <div className="bg-gray-100 border-b-2 border-black px-4 py-2">
              <h2 className="text-xs font-bold tracking-widest">SPECIAL INSTRUCTIONS</h2>
            </div>
            <div className="p-3">
              <textarea value={techPackData.specialInstructions} onClick={() => handleFieldClick('specialInstructions')} onChange={(e) => updateField('specialInstructions', e.target.value)} rows={4} placeholder="Any special requirements..." className="w-full text-sm bg-transparent outline-none resize-none text-gray-700 placeholder-gray-300" style={{ caretColor: 'black' }} />
            </div>
          </div>

        </div>

        {/* 
          FIX 1 (cont) — export bar fixed at bottom-[65px] to sit directly above
          the NavBar (fixed bottom-0 z-50). z-40 keeps it below NavBar but above content.
        */}
        <div className="fixed bottom-[65px] left-0 right-0 z-40 bg-white border-t-2 border-black flex flex-col">

          {/* Suggestions strip — only when a field is active */}
          {activeField && (
            <div className="flex items-center gap-2 px-3 py-2 overflow-x-auto border-b border-gray-200" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <ContextualToolbar
                activeField={activeField}
                currentValue={techPackData[activeField]}
                onSelect={(value) => {
                  updateField(activeField, value);
                  setActiveField(null);
                }}
              />
            </div>
          )}

          {/* Export row */}
          <div className="flex items-center justify-between px-4 py-1">
            <span className="text-xs text-gray-400 font-bold tracking-widest">PINPOINT</span>
            <button disabled={isExporting} onClick={handleExport} className="px-3 py-1 bg-black text-white font-bold text-xs tracking-widest hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed">
              {isExporting ? 'EXPORTING...' : 'EXPORT PDF'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Shared sub-components (desktop, unchanged) ────────────────────────────────

function GridInput({ value, isActive, onClick, onChange }) {
  return (
    <input
      type="text"
      value={value}
      onClick={onClick}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full text-sm font-medium bg-transparent outline-none ${isActive ? 'text-black' : 'text-gray-700'}`}
      style={{ caretColor: 'black' }}
    />
  );
}

function SpecGridRow({ label, value, isActive, onClick, onChange }) {
  return (
    <div className="grid grid-cols-5 border-b-2 border-black h-9">
      <div className="col-span-2 bg-gray-100 border-r-2 border-black flex items-center px-3">
        <span className="text-xs font-bold">{label}</span>
      </div>
      <div className="col-span-3 flex items-center px-3">
        <GridInput value={value} isActive={isActive} onClick={onClick} onChange={onChange} />
      </div>
    </div>
  );
}

function GridTextArea({ value, isActive, onClick, onChange }) {
  return (
    <textarea
      value={value}
      onClick={onClick}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full h-full text-xs font-medium bg-transparent outline-none resize-none ${isActive ? 'text-black' : 'text-gray-700'}`}
      style={{ caretColor: 'black' }}
    />
  );
}

// ── Mobile field (FIX 3) ──────────────────────────────────────────────────────

// Label area now has grey background + right border divider, matching desktop SpecGridRow
function MobileField({ label, value, isActive, onClick, onChange, noBorder = false }) {
  return (
    <div className={`flex items-center min-h-[44px] ${noBorder ? '' : 'border-b border-gray-200'}`}>
      {/* FIX 3: grey bg + border-r-2 border-black to mirror desktop label style */}
      <div className="bg-gray-100 border-r-2 border-black self-stretch flex items-center px-3 w-32 flex-shrink-0">
        <span className="text-xs font-bold text-gray-700 tracking-wide">{label}</span>
      </div>
      <input
        type="text"
        value={value}
        onClick={onClick}
        onChange={(e) => onChange(e.target.value)}
        className={`flex-1 text-sm bg-transparent outline-none py-2 px-3 ${isActive ? 'text-black' : 'text-gray-700'}`}
        style={{ caretColor: 'black' }}
      />
    </div>
  );
}

// ── SketchUploadZone (FIX 2: added onImageLoad prop) ─────────────────────────

function SketchUploadZone({ label, image, onUpload, onRemove, onImageLoad }) {
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    onUpload(file);
  };

  return (
    <div className="w-full h-full relative">
      {image ? (
        <div className="w-full h-full relative group">
          <img
            src={image.preview}
            alt={label}
            className="w-full h-full object-contain"
            // FIX: use offsetHeight (rendered px) not naturalHeight (raw image px)
            onLoad={(e) => onImageLoad && onImageLoad(e.target.offsetHeight)}
          />
          {/* opacity-100 on mobile (no hover), group-hover on desktop */}
          <button onClick={onRemove} className="absolute top-1 right-1 bg-black text-white text-xs w-5 h-5 flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
            ✕
          </button>
          <span className="absolute bottom-1 left-0 right-0 text-center text-xs font-bold text-gray-500">{label}</span>
        </div>
      ) : (
        <div
          className="w-full h-full border-2 border-dashed border-gray-400 flex flex-col items-center justify-center cursor-pointer hover:border-black hover:bg-gray-100 transition"
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <svg className="w-10 h-10 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-xs font-bold text-gray-400">{label}</span>
          <span className="text-xs text-gray-300 mt-1">click or drag & drop</span>
          <span className="text-xs text-gray-300 mt-2 text-center px-2">Get sketches from the <span className="underline">Prototype</span> page's Export tab</span>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          onUpload(e.target.files[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

// ── ContextualToolbar (unchanged) ─────────────────────────────────────────────

function ContextualToolbar({ activeField, currentValue, onSelect }) {
  const suggestions = {
    productType: ['T-Shirt', 'Hoodie', 'Sweatshirt', 'Pants', 'Jacket', 'Shorts', 'Tank Top', 'Polo', 'Long Sleeve', 'Crewneck', 'Zip-Up Hoodie', 'Bomber Jacket', 'Coach Jacket', 'Windbreaker', 'Vest', 'Joggers', 'Track Pants', 'Cargo Pants', 'Flannel Shirt', 'Quarter Zip'],
    primaryColor: ['Black', 'White', 'Navy', 'Forest Green', 'Burgundy', 'Grey', 'Cream / Off-White', 'Tan / Khaki', 'Olive', 'Royal Blue', 'Red', 'Cobalt', 'Charcoal', 'Sand', 'Brown', 'Pink', 'Purple', 'Orange', 'Yellow', 'Slate Blue'],
    accentColors: ['None', 'White', 'Black', 'Red', 'Navy', 'Gold', 'Silver', 'Grey', 'Cream', 'Green', 'Tan', 'Orange', 'Pink', 'Blue', 'Brown'],
    material: ['100% Cotton', '100% Polyester', '80% Cotton / 20% Polyester', '65% Cotton / 35% Polyester', '50% Cotton / 50% Polyester', 'French Terry', 'Fleece', 'Ripstop Nylon', 'Canvas', 'Denim', 'Linen', 'Bamboo', 'Merino Wool', 'Corduroy', 'Twill', 'Mesh', 'Jersey Knit', 'Waffle Knit', 'Modal', 'Pique'],
    weight: ['Lightweight (3-4 oz)', 'Lightweight (4-5 oz)', 'Medium (5-6 oz)', 'Medium (6-7 oz)', 'Heavy (7-8 oz)', 'Heavy (8-9 oz)', 'Heavy (9+ oz)', 'Ultra Heavy (10+ oz)'],
    finishTexture: ['Matte', 'Glossy', 'Brushed', 'Distressed', 'Soft Hand', 'Garment Dyed', 'Stone Washed', 'Enzyme Washed', 'Vintage Wash', 'Suede Feel', 'Peached', 'Slub'],
    printMethod: ['Screen Print', 'DTG (Direct to Garment)', 'Embroidery', 'Heat Transfer', 'Sublimation', 'Puff Print', 'Discharge Print', 'Foil Print', 'Plastisol', 'Water-Based Ink', 'Vinyl Cut', 'Woven Label', 'Rubber Patch', 'None'],
    specialFeatures: ['Pockets', 'Hood', 'Drawstrings', 'Zipper', 'Elastic Waist', 'Ribbed Cuffs', 'Kangaroo Pocket', 'Cargo Pockets', 'Chest Pocket', 'Side Slits', 'Thumbholes', 'Half Zip', 'Full Zip', 'Button Placket', 'Raglan Sleeves', 'Drop Shoulder', 'Contrast Stitching', 'Reflective Detail', 'Mesh Lining', 'Adjustable Hem'],
    measurements: ['S: 18"W x 28"L', 'M: 20"W x 29"L', 'L: 22"W x 30"L', 'XL: 24"W x 31"L', 'Run true to size', 'Oversized fit', 'Slim fit', 'Relaxed fit', 'See attached spec sheet'],
    sizes: ['XS-XL', 'S-XL', 'S-XXL', 'XS-XXL', 'XS-3XL', 'S-3XL', 'One Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
    sampleQuantity: ['1', '2', '3', '5', '10'],
    orderQuantity: ['50', '100', '150', '200', '250', '300', '500', '750', '1000', '1500', '2000', '2500', '5000'],
    targetPrice: ['$3-5 per unit', '$5-8 per unit', '$8-12 per unit', '$12-18 per unit', '$18-25 per unit', '$25-35 per unit', '$35-50 per unit', 'Open to quote', 'Negotiable'],
    description: [
      'Heavyweight oversized tee with dropped shoulders',
      'Classic fitted crewneck with chest logo',
      'Relaxed pullover hoodie with kangaroo pocket',
      'Slim fit jogger with elastic waistband',
      'Washed coach jacket with snap buttons',
      'Vintage-style crewneck sweatshirt',
      'Cargo pants with side pockets and adjustable hem',
    ],
    specialInstructions: [
      'Match Pantone color exactly',
      'Provide swatch before production',
      'Include hang tags and labels',
      'Poly bag each unit individually',
      'Fold and box pack',
      'No logo on packaging',
      'OEKO-TEX certified materials only',
      'Send pre-production sample for approval',
      'ISO 9001 compliance required',
      'Ethical manufacturing certification required',
    ],
  };

  const options = suggestions[activeField] || [];
  if (options.length === 0) return null;

  return (
    <>
      <span className="text-xs font-bold text-gray-500 tracking-widest flex-shrink-0">SUGGESTIONS:</span>
      {options.map((option) => (
        <button
          key={option}
          onClick={() => onSelect(option)}
          className="px-4 py-1.5 text-xs font-bold tracking-wide bg-gray-100 hover:bg-black hover:text-white border-2 border-black transition flex-shrink-0"
        >
          {option}
        </button>
      ))}
    </>
  );
}