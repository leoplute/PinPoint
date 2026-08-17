//Prototype.jsx
import { useState, useEffect } from "react";
import { useBlocker } from "react-router-dom";
import NavBar from "../components/NavBar";
import ModelSelector from "../components/ModelSelector";
import ModelEditor from "../components/ModelEditor";


export default function Prototype() {

  useEffect(() => {
    document.title = "Prototype - PinPoint";
  }, []);

  const [selectedUrl, setSelectedUrl] = useState(null);
  const [selectedMaterial, setSelectedMaterial] = useState('cotton')
  const [selectedColor, setSelectedColor] = useState("#ffffff")

  const handleSelect = (url, material, color) => {
    setSelectedUrl(url);
    setSelectedMaterial(material);
    setSelectedColor(color || '#ffffff')
  }

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !!selectedUrl && currentLocation.pathname !== nextLocation.pathname
  ); 


  return (
    <div className="flex bg-background w-screen h-screen pb-24 md:pb-0">

      {/* Unsaved changes pop up — only shows when user tries to navigate away while in the editor */}
      {blocker.state === "blocked" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md mx-4 shadow-xl">
            <h3 className="text-2xl font-light text-slate-900 mb-4">
              Leave without saving?
            </h3>
            <p className="text-slate-600 mb-8">
              Your current design edits will be lost. Save your design first if you want to keep them.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => blocker.reset()}
                className="flex-1 px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Stay
              </button>
              <button
                onClick={() => blocker.proceed()}
                className="flex-1 px-6 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                Leave anyway
              </button>
            </div>
          </div>
        </div>
      )}

      <aside className="hidden md:block md:w-60">
        <NavBar />
      </aside>

      <aside className="md:hidden">
        <NavBar />
      </aside>
      
      <main className="flex-1 overflow-y-auto">
        {!selectedUrl ? (
          <ModelSelector onSelect={handleSelect} />
        ) : (
          <ModelEditor 
            modelUrl={selectedUrl} 
            initialMaterial={selectedMaterial}
            initialColor={selectedColor}
            onBack={() => setSelectedUrl(null)} 
          />
        )}
      </main>
    </div>
  );
}