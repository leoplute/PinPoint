// ModelEditor.jsx
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gzip, gunzip } from 'fflate';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'; // used for saving 3d models
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'; // used for logo placement
import { useAuth } from "../contexts/AuthContext"
import Notification from './Notification';
import ColorTab from './ColorTab';
import MaterialTab from './MaterialTab';
import ExportTab from './ExportTab';
import LogoTab from './LogoTab';
import ElementsTab from './ElementsTab';

const ModelEditor = ({ modelUrl, initialMaterial = 'cotton', initialColor = '#ffffff', onBack }) => {

  const { user, authHeaders } = useAuth();

  // tab state
  const [activeTab, setActiveTab] = useState('elements');
  const activeTabRef = useRef('elements'); 
  const [designName, setDesignName] = useState('');

  // notification state
  const [notification, setNotification] = useState({ message: '', type: '' }); // type: 'success' or 'error'

  // loading progress state
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // track the currently used material so when we save, we can store what they have selected for that model
  const [currentMaterial, setCurrentMaterial] = React.useState(initialMaterial);

  // logo placement state
  const [placingLogo, setPlacingLogo ] = useState(false);
  const placingLogoRef = useRef(false)
  const logoTextureRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  // logo selection and editing state
  const [selectedLogo, setSelectedLogo] = useState(null);
  const selectedLogoRef = useRef(null); // ref for accessing in event handlers
  const [logoScaleUI, setLogoScaleUI] = useState(1.0); // UI state for slider
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const isDraggingLogoRef = useRef(false);
  const logosRef = useRef([]); // track all placed logo decal meshes
  const elementDefaultSizeRef = useRef(0.5);
  const [logoRotationUI, setLogoRotationUI] = useState(0);
  const logoRotationRef = useRef(0);         

  // refs to persist threeJS objects across renders
  const containerRef = useRef(null);  
  const sceneRef = useRef(null); 
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const animationIdRef = useRef(null);
  const modelRef = useRef(null); //ref to the clothing model itself, for export
  const colorPickerRef = useRef(null); // ref for color picker component
  const currentColorRef = useRef(initialColor); // tracks current color so material changes preserve it

  // function to show notifications
  const showNotification = (message, type = 'error') => {
    setNotification({ message, type });
    // auto-hide after 3 seconds
    setTimeout(() => {
      setNotification({ message: '', type: '' });
    }, 3000);
  };

  // initialize threeJS scene, camera, renderer. 
  const initThree = (container) => {
    // create scene with light gray background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);
    sceneRef.current = scene;

    // create perspective camera (fov, aspect ratio, near clip, far clip)
    const camera = new THREE.PerspectiveCamera(
      60, 
      container.clientWidth / container.clientHeight, 
      0.1, 
      100
    );

    // position camera away from origin
    camera.position.set(0, 1.2, 3);
    cameraRef.current = camera;

    // create renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(container.clientWidth, container.clientHeight);
     // add canvas to div element where it will be displayed
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // setup orbit controls for rotating and zooming with mouse / trackpad
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
  };

  // add lighting to the scene ( 2 lights, one ambient, and one directional)
  const setupLights = () => {
    // ambient light = no shadows and lights it all equally.
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    sceneRef.current.add(ambient);
    
    // directional light - this creates the shadows
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(5, 10, 7);
    sceneRef.current.add(directional);
  };

  // shared handler for when a GLTF model finishes loading
  // used by both loader.load() and loader.parse() (compressed path)
  const onGltfLoaded = (gltf) => {
    const model = gltf.scene;

    if (modelRef.current){
      sceneRef.current.remove(modelRef.current);
    }
    
    const boundingbox = new THREE.Box3().setFromObject(model);  
    const size = boundingbox.getSize(new THREE.Vector3());  
    const maxDim = Math.max(size.x, size.y, size.z);     
    const scale = maxDim > 0 ? (1.8 / maxDim) : 1.0;
    model.scale.set(scale, scale, scale);
    
    const newBbox = new THREE.Box3().setFromObject(model);
    const center = newBbox.getCenter(new THREE.Vector3());
    model.position.sub(center);
    
    sceneRef.current.add(model);
    modelRef.current = model;

    if(initialMaterial !== 'cotton') {
      changeMaterial(initialMaterial);
    }

    if(initialColor !== '#ffffff') {
      setTimeout(() => changeColor(initialColor), 500);
    }

    logosRef.current = [];
    sceneRef.current.traverse((child) => {
      if (child.isMesh && child.userData.isLogoDecal) {
        if (child.userData.initialSize && !(child.userData.initialSize instanceof THREE.Vector3)) {
          const size = child.userData.initialSize;
          child.userData.initialSize = new THREE.Vector3(size.x, size.y, size.z);
        }
        if (child.userData.hitPoint && !(child.userData.hitPoint instanceof THREE.Vector3)) {
          const point = child.userData.hitPoint;
          child.userData.hitPoint = new THREE.Vector3(point.x, point.y, point.z);
        }
        if (child.userData.orientation && !(child.userData.orientation instanceof THREE.Euler)) {
          const orient = child.userData.orientation;
          child.userData.orientation = new THREE.Euler(orient._x, orient._y, orient._z, orient._order);
        }
        if (child.userData.normal && !(child.userData.normal instanceof THREE.Vector3)) {
          const norm = child.userData.normal;
          child.userData.normal = new THREE.Vector3(norm.x, norm.y, norm.z);
        }
        if (child.userData.targetMesh && !child.userData.targetMesh.isMesh) {
          modelRef.current.traverse((obj) => {
            if (obj.isMesh && !obj.userData.isLogoDecal) {
              child.userData.targetMesh = obj;
            }
          });
        }
        logosRef.current.push(child);
        console.log('Reconstructed logo decal with proper Three.js objects');
      }
    });
    
    if (logosRef.current.length > 0) {
      console.log(`Loaded ${logosRef.current.length} logo(s) from saved design`);
    }

    setLoadingProgress(100);
  };

  // load the 3d model from file
  const loadModel = (url) => {
    setLoadingProgress(0);

    const loader = new GLTFLoader();

    // compressed path: fetch, decompress with fflate, then parse
    if (url.endsWith('.gz')) {
      fetch(url)
        .then(res => res.arrayBuffer())
        .then(compressedBuffer => {
          console.log(`Downloaded compressed GLB: ${(compressedBuffer.byteLength / (1024 * 1024)).toFixed(2)} MB`);
          setLoadingProgress(50);

          gunzip(new Uint8Array(compressedBuffer), (err, decompressed) => {
            if (err) {
              console.error('Decompression error:', err);
              setLoadingProgress(100);
              return;
            }
            console.log(`Decompressed GLB: ${(decompressed.byteLength / (1024 * 1024)).toFixed(2)} MB`);
            setLoadingProgress(75);

            loader.parse(
              decompressed.buffer,
              '',
              (gltf) => {
                onGltfLoaded(gltf);
              },
              (error) => {
                console.error('Error parsing decompressed GLB:', error);
                setLoadingProgress(100);
              }
            );
          });
        })
        .catch(err => {
          console.error('Error fetching compressed model:', err);
          setLoadingProgress(100);
        });
      return;
    }

    // normal (uncompressed) path
    loader.load(
      url,
      (gltf) => {
        onGltfLoaded(gltf);
      },
      (progress) => {
        const percentComplete = (progress.loaded / progress.total * 100);
        setLoadingProgress(percentComplete);
      },
      (error) => {
        console.log('Error loading model:', url);
        console.log('Error details: ', error);
        setLoadingProgress(100);
      }
    );
  };

  // animation loop, runs every frame
  const animate = () => {
    animationIdRef.current = requestAnimationFrame(animate);
    // update camera controls
    //controlsRef.current?.update();  
    // render scene
    rendererRef.current?.render(sceneRef.current, cameraRef.current); 
  };

  // function to traverse entire scene and changes the color of all mesh materials
  const changeColor = (hexColor) => {
    if (!sceneRef.current) return;
    currentColorRef.current = hexColor; // save so material switches can preserve the color

    sceneRef.current.traverse( (child) => {
      if(child.isMesh && !child.userData.isLogoDecal) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.color && m.color.set(hexColor));
        } else {
          child.material.color && child.material.color.set(hexColor);
        }
      }
    });
  };

  // function changes material using downloaded PBR texture sets
  const changeMaterial = (materialType) => {
    setCurrentMaterial(materialType);
    if (!sceneRef.current) return;

    // map material names to their texture folder names in /public/textures/
    //  - downloaded form ambientCG.com
    const textureMaterials = {
      'cotton':       'Fabric030_1K-JPG',
      'heavy cotton': 'Fabric045_1K-JPG',
      'denim':        'Fabric077_1K-JPG',
      'polyester':    'Fabric061_1K-JPG',
      'leather':      'Leather037_1K-JPG',
      'silk':         'Fabric082A_1K-JPG',
      'nylon shell':  'Fabric048_1K-JPG',
      'chunky knit':  'Fabric018_1K-JPG',
      'fine rib knit':'Fabric079_1K-JPG',
    };

    const textureFolder = textureMaterials[materialType];
    if (!textureFolder) {
      console.warn('No texture found for material:', materialType);
      return;
    }

    const loader = new THREE.TextureLoader();
    const base = `/textures/${textureFolder}`;

    // resolve with null on error so missing files (like AO) don't break everything
    const loadOptional = (path) => new Promise(res => {
      loader.load(path, res, undefined, () => {
        console.warn('Texture not found, skipping:', path);
        res(null);
      });
    });

    Promise.all([
      loadOptional(`${base}/${textureFolder}_NormalGL.jpg`),
      loadOptional(`${base}/${textureFolder}_Roughness.jpg`),
      loadOptional(`${base}/${textureFolder}_AmbientOcclusion.jpg`),
    ]).then(([normal, roughness, ao]) => {

      console.log('Textures loaded for:', textureFolder, { normal: !!normal, roughness: !!roughness, ao: !!ao });

      [normal, roughness, ao].forEach(t => {
        if (!t) return;
        t.flipY = false;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(6, 6);
      });

      sceneRef.current.traverse((child) => {
        if (child.isMesh && !child.userData.isLogoDecal) {
          child.material = child.material.clone();
          child.material.color.set(currentColorRef.current); // preserve current color

          // normalize UVs if they're way out of 0-1 range
          const uv = child.geometry.attributes.uv;
          if (uv) {
            let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
            for (let i = 0; i < uv.count; i++) {
              minU = Math.min(minU, uv.getX(i));
              maxU = Math.max(maxU, uv.getX(i));
              minV = Math.min(minV, uv.getY(i));
              maxV = Math.max(maxV, uv.getY(i));
            }
            const rangeU = maxU - minU;
            const rangeV = maxV - minV;
            if (maxU > 10 || minU < -1 || maxV > 10 || minV < -1) {
              if (!child.geometry.userData.originalUV) {
                child.geometry.userData.originalUV = new Float32Array(uv.array);
              }
              const newUVArray = new Float32Array(uv.array.length);
              for (let i = 0; i < uv.count; i++) {
                newUVArray[i * 2]     = (uv.getX(i) - minU) / rangeU;
                newUVArray[i * 2 + 1] = (uv.getY(i) - minV) / rangeV;
              }
              child.geometry.setAttribute('uv', new THREE.BufferAttribute(newUVArray, 2));
            }
          }

          child.material.map = null;        // skip albedo — color comes from color picker
          child.material.normalMap = normal;
          child.material.roughnessMap = roughness;
          child.material.aoMap = ao;
          child.material.roughness = 1.0;
          child.material.metalness = 0.0;
          if (!child.geometry.attributes.uv2 && child.geometry.attributes.uv) {
            child.geometry.setAttribute('uv2', child.geometry.attributes.uv);
          }
          child.material.needsUpdate = true;
        }
      });
    });
  };

  // array of preset colors w/ names and their hex colors
  const presetColors = [
    { hex: '#4169E1', name: 'Royal Blue' },
    { hex: '#DC143C', name: 'Crimson' },
    { hex: '#228B22', name: 'Forest Green' },
    { hex: '#000000', name: 'Black' },
    { hex: '#FFD700', name: 'Gold' },
    { hex: '#8B4513', name: 'Brown' },
    { hex: '#4B0082', name: 'Indigo' },
    { hex: '#808080', name: 'Grey' },
  ];

  // array of available materials
  const materials = ['cotton', 'heavy cotton', 'denim', 'polyester', 'leather', 'silk', 'nylon shell', 'chunky knit', 'fine rib knit'];

  // main effect, runs once when component mounts or modelType changes
  useEffect(() => {
    if (!containerRef.current) return;
    
    // store ref for cleanup
    const container = containerRef.current; 
    
    // initialize three.js environment
    initThree(container);
    setupLights();
    loadModel(modelUrl);
    animate();

    // add click listener for logo placement AND selection
    const handleCanvasClick = (event) => {
      if (placingLogoRef.current) {
        placeLogo(event);
      } else {
        selectLogo(event);
      }
    };
    
    const handleMouseDown = (event) => {
      // Start dragging if we clicked on the selected logo
      if (!placingLogoRef.current && selectedLogoRef.current && (activeTabRef.current === 'logo' || activeTabRef.current === 'elements')) {
        const rect = rendererRef.current.domElement.getBoundingClientRect();
        mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
        const logoIntersects = raycasterRef.current.intersectObjects(logosRef.current, false);
        
        if (logoIntersects.length > 0 && logoIntersects[0].object === selectedLogoRef.current) {
          setIsDraggingLogo(true);
          isDraggingLogoRef.current = true;
          controlsRef.current.enabled = false; // disable orbit controls during drag
          console.log('Started dragging logo');
        }
      }
    };
    
    const handleMouseMove = (event) => {
      if (isDraggingLogoRef.current && selectedLogoRef.current) {
        repositionLogo(event);
      }
    };
    
    const handleMouseUp = () => {
      if (isDraggingLogoRef.current) {
        setIsDraggingLogo(false);
        isDraggingLogoRef.current = false;
        controlsRef.current.enabled = true; // re-enable orbit controls
        console.log('Stopped dragging logo');
      }
    };

    // ── TOUCH SUPPORT: extract first touch as a mouse-like event object ──────
    // repositionLogo and handleMouseDown only need clientX/Y, so we can pass
    // a plain object shaped the same way — no changes needed to those functions.
    const getTouchAsMouseEvent = (e) => ({
      clientX: e.touches[0].clientX,
      clientY: e.touches[0].clientY,
    });

    const handleTouchStart = (e) => {
      if (e.touches.length === 1) {
        handleMouseDown({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
      }
    };
    const handleTouchMove = (e) => {
      if (isDraggingLogoRef.current && e.touches.length === 1) {
        e.preventDefault(); // prevent page scroll while dragging
        repositionLogo({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
      }
    };
    const handleTouchEnd = () => handleMouseUp();
    // ─────────────────────────────────────────────────────────────────────────

    rendererRef.current?.domElement.addEventListener('click', handleCanvasClick);
    rendererRef.current?.domElement.addEventListener('mousedown', handleMouseDown);
    rendererRef.current?.domElement.addEventListener('mousemove', handleMouseMove);
    rendererRef.current?.domElement.addEventListener('mouseup', handleMouseUp);
    // passive:false is required so e.preventDefault() works inside touch handlers
    rendererRef.current?.domElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    rendererRef.current?.domElement.addEventListener('touchmove',  handleTouchMove,  { passive: false });
    rendererRef.current?.domElement.addEventListener('touchend',   handleTouchEnd);
    console.log('ModelEditor click listener added')

    // cleanup when component unmounts or modelType changes
    return () => {
      // stop animation loop
      cancelAnimationFrame(animationIdRef.current); 
      // free controls
      controlsRef.current?.dispose();  
      // free renderer
      rendererRef.current?.dispose();  
      // remove event listeners
      rendererRef.current?.domElement.removeEventListener('click', handleCanvasClick);
      rendererRef.current?.domElement.removeEventListener('mousedown', handleMouseDown);
      rendererRef.current?.domElement.removeEventListener('mousemove', handleMouseMove);
      rendererRef.current?.domElement.removeEventListener('mouseup', handleMouseUp);
      rendererRef.current?.domElement.removeEventListener('touchstart', handleTouchStart);
      rendererRef.current?.domElement.removeEventListener('touchmove',  handleTouchMove);
      rendererRef.current?.domElement.removeEventListener('touchend',   handleTouchEnd);
      if (container && rendererRef.current?.domElement) {
        // remove canvas from dom
        container.removeChild(rendererRef.current.domElement);
      }
    };
  }, [modelUrl]);

  // save the current 3d model design to supabase
  // - exports the entire scene including decals/logos
  const handleSave = async () => {
    if(!designName.trim()) {
      showNotification('Please enter a name for your design', 'error');
      return;
    }

    // Check if user is signed in
    if(!user) {
      showNotification('You must be signed in to save designs', 'error');
      return;
    }

    if(!sceneRef.current){
      showNotification('No model to save', 'error');
      return;
    }

    //export the entire scene as a .glb file (includes model + decals)
    const exporter = new GLTFExporter();
    exporter.parse(
      sceneRef.current,
      async (result) => {
        // verify we got binary output (ArrayBuffer)
        if (!(result instanceof ArrayBuffer)) {
          console.error('GLTFExporter returned non-binary output:', result);
          showNotification('Export failed: invalid GLB output', 'error');
          return;
        }

        const originalMB = (result.byteLength / (1024 * 1024)).toFixed(2);
        console.log(`GLB size before compression: ${originalMB} MB`);

        // compress the GLB before uploading to stay under Supabase 50MB limit
        const uint8 = new Uint8Array(result);
        gzip(uint8, async (err, compressed) => {
          if (err) {
            console.error('Compression error:', err);
            showNotification('Compression failed', 'error');
            return;
          }

          const compressedMB = (compressed.byteLength / (1024 * 1024)).toFixed(2);
          console.log(`GLB size after compression: ${compressedMB} MB`);
          console.log(`Compression ratio: ${((1 - compressed.byteLength / result.byteLength) * 100).toFixed(1)}% reduction`);

          const blob = new Blob([compressed], { type: 'application/octet-stream' });

          const formData = new FormData();
          formData.append('file', blob, `${designName}.glb.gz`);
          formData.append('name', designName);
          formData.append('material', currentMaterial);
          formData.append('color', currentColorRef.current);

          try {
            setIsSaving(true);
            const response = await fetch(
              `${import.meta.env.VITE_API_URL}/designs/save`,
              {
                method: 'POST',
                headers: authHeaders,
                body: formData,
              }
            );

            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.detail || 'Failed to save design');
            }

            showNotification('Design saved successfully', 'success');
            setDesignName('');

          } catch (error) {
            console.error('Error saving design:', error);
            showNotification('Error saving design', 'error');
          } finally {
            setIsSaving(false);
          }
        });
      },
      (error) => {
        console.error('GLTFExporter error:', error);
      },
      { binary: true }
    );
  };

  // download the current 3d model design to local computer
  // - exports the entire scene including decals/logos
  const handleDownload = () => {
    if(!designName.trim()) {
      showNotification('Please enter a name for your design', 'error');
      return;
    }

    if(!sceneRef.current){
      showNotification('No model to download', 'error');
      return;
    }

    const exporter = new GLTFExporter();
    exporter.parse(
      sceneRef.current,
      (result) => {
        let blob;
        
        if (result instanceof ArrayBuffer) {
          blob = new Blob([result], { type: 'model/gltf-binary' });
        } else {
          console.error('GLTFExporter returned non-binary output:', result);
          showNotification('Export failed: invalid GLB output', 'error');
          return;
        }

        // create download link and trigger download
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${designName}.glb`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showNotification('Design downloaded successfully', 'success');
      },
      (error) => {
        console.error('GLTFExporter error:', error);
        showNotification('Download failed', 'error');
      },
      { binary: true }
    );
  };

  // capture front and back view screenshots and download them for use in the tech pack
  const handleScreenshots = () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) {
      showNotification('No model loaded', 'error');
      return;
    }
  
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
  
    const origPosition = camera.position.clone();
    const origTarget = controlsRef.current?.target.clone() || new THREE.Vector3(0, 0, 0);
    const origAspect = camera.aspect;
  
    // portrait dimensions (phone-like)
    const shotWidth = 800;
    const shotHeight = 1200;
    const aspect = shotWidth / shotHeight;
  
    // get model bounds
    const bbox = new THREE.Box3().setFromObject(modelRef.current);
    const size = bbox.getSize(new THREE.Vector3());
    const dist = size.y * 1.2; // tighter — was 2.0x maxDim
    const height = size.y * 0.3;
  
    const captureShot = (filename) => {
      // resize renderer to portrait, render, capture, restore
      renderer.setSize(shotWidth, shotHeight);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
  
    const baseName = designName || 'design';
  
    // front shot
    camera.position.set(0, height, dist);
    camera.lookAt(0, 0, 0);
    captureShot(`${baseName}-front.png`);
  
    setTimeout(() => {
      // back shot
      camera.position.set(0, height, -dist);
      camera.lookAt(0, 0, 0);
      captureShot(`${baseName}-back.png`);
  
      // restore everything
      const container = containerRef.current;
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = origAspect;
      camera.updateProjectionMatrix();
      camera.position.copy(origPosition);
      if (controlsRef.current) {
        controlsRef.current.target.copy(origTarget);
        controlsRef.current.update();
      }
      camera.lookAt(origTarget);
  
      showNotification('Screenshots downloaded!', 'success');
    }, 200);
  };


  const handleLogoUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const texture = new THREE.Texture(img);
        texture.needsUpdate = true;
        texture.format = THREE.RGBAFormat;
        texture.premultiplyAlpha = false;
        logoTextureRef.current = texture;
        setPlacingLogo(true);
        placingLogoRef.current = true;
        console.log('setPlacingLogo(true) called');
        showNotification('Logo loaded! Click on the model to place it.', 'success');
      };
      img.onerror = () => {
        showNotification('Could not load the image file', 'error');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  // load a preset element image by URL and start placement (same pipeline as logo)
  const handleElementSelect = async (src, defaultSize = 0.5, prebuiltFile = null) => {
    elementDefaultSizeRef.current = defaultSize;
    logoRotationRef.current = 0;   // reset rotation on new placement
    setLogoRotationUI(0);
    if (prebuiltFile) {
      handleLogoUpload(prebuiltFile);
    } else {
      const response = await fetch(src);
      const blob = await response.blob();
      const file = new File([blob], 'element.png', { type: blob.type });
      handleLogoUpload(file);
    }
  };

  // clear logo selection when switching away from logo tab
  useEffect(() => {
    // sync ref with state for event handlers
    activeTabRef.current = activeTab;
    selectedLogoRef.current = selectedLogo;

    // orbit rotation so touch drags move the logo instead of spinning the model.
    // When deselected or on another tab, restore normal single-finger rotation.
    if (controlsRef.current) {
      if (selectedLogo && (activeTab === 'logo' || activeTab === 'elements')) {
        controlsRef.current.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_PAN };
      } else {
        controlsRef.current.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      }
    }
    
    if (activeTab !== 'logo' && activeTab !== 'elements' && selectedLogo) {
      // remove selection highlight
      if (selectedLogo.material) {
        selectedLogo.material.emissive.setHex(0x000000);
        selectedLogo.material.emissiveIntensity = 0;
        selectedLogo.material.needsUpdate = true;
      }
      setSelectedLogo(null);
    }
  }, [activeTab, selectedLogo]);

  // place logo on the 3d model at click location
  const placeLogo = (event) => {
      
    if (!placingLogoRef.current || !logoTextureRef.current || !modelRef.current) return;

    const rect = rendererRef.current.domElement.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    console.log('PLACING LOGO - Mouse coords:', mouseRef.current.x, mouseRef.current.y);

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const intersects = raycasterRef.current.intersectObject(modelRef.current, true);


    if (intersects.length === 0) {
      console.log('No hit on model for logo placement');
      return;
    }

    const hit = intersects[0];
    const mesh = hit.object;

    console.log('PLACING LOGO - Hit point:', hit.point);
    console.log('PLACING LOGO - Hit mesh:', mesh.name || mesh.id);

    // compute orientation so decal lays flush with surface
    let normal = new THREE.Vector3();
    if (hit.face) {
      normal.copy(hit.face.normal).transformDirection(mesh.matrixWorld);
    } else {
      normal.set(0, 0, 1);
    }

    const up = new THREE.Vector3(0, 0, 1);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, normal.normalize());
    const orientation = new THREE.Euler().setFromQuaternion(quat);

    const s = elementDefaultSizeRef.current;
    const size = new THREE.Vector3(s, s, s);
    const decalGeo = new DecalGeometry(mesh, hit.point, orientation, size);

    // Offset all vertices of the decal geometry slightly along the normal
    const positions = decalGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const vertex = new THREE.Vector3(
        positions.getX(i),
        positions.getY(i),
        positions.getZ(i)
      );
      vertex.add(normal.clone().multiplyScalar(0.0005)); // Tiny offset per vertex
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    positions.needsUpdate = true;

    const decalMat = new THREE.MeshPhongMaterial({
      map: logoTextureRef.current,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });

    const decalMesh = new THREE.Mesh(decalGeo, decalMat);
    decalMesh.renderOrder = 1;
    
    // mark this as a logo decal with initial scale and all placement data
    decalMesh.userData.isLogoDecal = true;
    decalMesh.userData.scale = 1.0;
    decalMesh.userData.initialSize = size.clone();
    decalMesh.userData.targetMesh = mesh;  // store the mesh we placed on
    decalMesh.userData.hitPoint = hit.point.clone();  // store the hit point
    decalMesh.userData.orientation = orientation.clone();  // store the orientation
    decalMesh.userData.normal = normal.clone();  // store the normal
    
    sceneRef.current.add(decalMesh);
    
    // track this logo
    logosRef.current.push(decalMesh);
  
    console.log('LOGO PLACED - Total logos:', logosRef.current.length);
    console.log('LOGO PLACED - Decal mesh:', decalMesh);

    setPlacingLogo(false);
    placingLogoRef.current = false;
    showNotification('Logo placed successfully', 'success');
    console.log('Placed logo decal on mesh:', mesh.name || mesh.id);
  };

  // cancel logo placement
  const cancelLogoPlacement = () => {
    setPlacingLogo(false);
    placingLogoRef.current = false;
    logoTextureRef.current = null;
    showNotification('Logo placement cancelled', 'success');
  };

  // select a logo by clicking on it
  const selectLogo = (event) => {
      
    // only allow selection when we're on logo and element tab and not placing a logo
    if ((activeTabRef.current !== 'logo' && activeTabRef.current !== 'elements') || placingLogoRef.current) {
      return;
    }

    const rect = rendererRef.current.domElement.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    
    // raycast against all logo decals
    const logoIntersects = raycasterRef.current.intersectObjects(logosRef.current, false);

    // clear previous selection highlight
    if (selectedLogoRef.current && selectedLogoRef.current.material) {
      selectedLogoRef.current.material.emissive.setHex(0x000000);
      selectedLogoRef.current.material.emissiveIntensity = 0;
      selectedLogoRef.current.material.needsUpdate = true;
    }

    if (logoIntersects.length > 0) {
      const clickedLogo = logoIntersects[0].object;
            
      // deselect if clicking same logo
      if (selectedLogoRef.current === clickedLogo) {
        clickedLogo.material.emissive.setHex(0x000000);
        clickedLogo.material.emissiveIntensity = 0;
        clickedLogo.material.needsUpdate = true;
        setSelectedLogo(null);
      } else {
        // use white subtle glow for elements, shapes, and logos when selected
        clickedLogo.material.emissive.setHex(0xffffff);
        clickedLogo.material.emissiveIntensity = 0.02;
        clickedLogo.material.needsUpdate = true;
        clickedLogo.material.needsUpdate = true;
        setSelectedLogo(clickedLogo);
        setLogoScaleUI(clickedLogo.userData.scale ?? 1.0);
        setLogoRotationUI(clickedLogo.userData.rotationDeg ?? 0);
        logoRotationRef.current = clickedLogo.userData.rotationDeg ?? 0;
      }
    } else {
      // clicked empty space - deselect
      if (selectedLogoRef.current && selectedLogoRef.current.material) {
        selectedLogoRef.current.material.emissive.setHex(0x000000);
        selectedLogoRef.current.material.emissiveIntensity = 0;
        selectedLogoRef.current.material.needsUpdate = true;
      }
      
      setSelectedLogo(null);
      setLogoScaleUI(1.0);
    }
  };

  // delete selected logo
  const deleteLogo = () => {
    if (!selectedLogo) return;

    // remove from scene
    sceneRef.current.remove(selectedLogo);
    
    // remove from tracking array
    logosRef.current = logosRef.current.filter(logo => logo !== selectedLogo);
    
    // clear selection
    setSelectedLogo(null);
    
    showNotification('Logo deleted', 'success');
  };

  // reposition logo by dragging
  const repositionLogo = (event) => {
    if (!selectedLogoRef.current || !modelRef.current) return;

    const rect = rendererRef.current.domElement.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const intersects = raycasterRef.current.intersectObject(modelRef.current, true);

    if (intersects.length === 0) return;

    const hit = intersects[0];
    const mesh = hit.object;

    // Compute orientation so decal lays flush with surface
    let normal = new THREE.Vector3();
    if (hit.face) {
      normal.copy(hit.face.normal).transformDirection(mesh.matrixWorld);
    } else {
      normal.set(0, 0, 1);
    }

    const up = new THREE.Vector3(0, 0, 1);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, normal.normalize());
    const orientation = new THREE.Euler().setFromQuaternion(quat);

    const storedRotation = selectedLogoRef.current.userData.rotationDeg || 0;
    if (storedRotation !== 0) {
      const rotQuat = new THREE.Quaternion().setFromAxisAngle(normal.normalize(), THREE.MathUtils.degToRad(storedRotation));
      quat.premultiply(rotQuat);
    }
    orientation.setFromQuaternion(quat); 

    // Get current scale from userData
    const currentScale = selectedLogoRef.current.userData.scale || 1.0;
    const initialSize = selectedLogoRef.current.userData.initialSize;
    const size = initialSize.clone().multiplyScalar(currentScale);

    // Create new decal geometry at new position
    const newDecalGeo = new DecalGeometry(mesh, hit.point, orientation, size);

    // Offset vertices
    const positions = newDecalGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const vertex = new THREE.Vector3(
        positions.getX(i),
        positions.getY(i),
        positions.getZ(i)
      );
      vertex.add(normal.clone().multiplyScalar(0.0005));
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    positions.needsUpdate = true;

    // Update geometry
    selectedLogoRef.current.geometry.dispose();
    selectedLogoRef.current.geometry = newDecalGeo;

    // Update stored placement data
    selectedLogoRef.current.userData.targetMesh = mesh;
    selectedLogoRef.current.userData.hitPoint = hit.point.clone();
    selectedLogoRef.current.userData.orientation = orientation.clone();
    selectedLogoRef.current.userData.normal = normal.clone();
  };

  // resize selected logo
  const resizeLogo = (newScale) => {
    console.log('RESIZE - Called with scale:', newScale);
    
    if (!selectedLogo) return;

    // Update UI state immediately for smooth slider
    setLogoScaleUI(newScale);

    // Get the original placement data from userData
    const initialSize = selectedLogo.userData.initialSize;
    const mesh = selectedLogo.userData.targetMesh;
    const point = selectedLogo.userData.hitPoint;
    const orientation = selectedLogo.userData.orientation;
    
    console.log('RESIZE - userData:', selectedLogo.userData);
    
    if (!initialSize || !mesh || !point || !orientation) {
      console.warn('Missing data for logo resize, falling back to simple scale');
      selectedLogo.scale.setScalar(newScale);
      selectedLogo.userData.scale = newScale;
      return;
    }

    // Calculate new size based on scale
    const newSize = initialSize.clone().multiplyScalar(newScale);
    
    console.log('RESIZE - Creating new decal geometry, old size:', initialSize, 'new size:', newSize);
    
    // Recreate the decal geometry with new size
    const newDecalGeo = new DecalGeometry(mesh, point, orientation, newSize);
    
    // Offset vertices (same as placement)
    const positions = newDecalGeo.attributes.position;
    const normal = selectedLogo.userData.normal;
    for (let i = 0; i < positions.count; i++) {
      const vertex = new THREE.Vector3(
        positions.getX(i),
        positions.getY(i),
        positions.getZ(i)
      );
      vertex.add(normal.clone().multiplyScalar(0.0005));
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    positions.needsUpdate = true;

    // Dispose old geometry and assign new one
    selectedLogo.geometry.dispose();
    selectedLogo.geometry = newDecalGeo;
    
    // Update stored scale in Three.js object
    selectedLogo.userData.scale = newScale;    
  };

  // rotate selected logo/element
  const rotateLogo = (degrees) => {
    if (!selectedLogo) return;
    logoRotationRef.current = degrees;

    const initialSize = selectedLogo.userData.initialSize;
    const mesh = selectedLogo.userData.targetMesh;
    const point = selectedLogo.userData.hitPoint;
    const normal = selectedLogo.userData.normal;
    const currentScale = selectedLogo.userData.scale || 1.0;

    if (!initialSize || !mesh || !point || !normal) return;

    // build orientation from normal + rotation angle
    const up = new THREE.Vector3(0, 0, 1);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, normal.normalize());
    const rotationQuat = new THREE.Quaternion().setFromAxisAngle(normal.normalize(), THREE.MathUtils.degToRad(degrees));
    quat.premultiply(rotationQuat);
    const orientation = new THREE.Euler().setFromQuaternion(quat);

    // store updated orientation
    selectedLogo.userData.orientation = orientation.clone();
    selectedLogo.userData.rotationDeg = degrees;

    const size = initialSize.clone().multiplyScalar(currentScale);
    const newDecalGeo = new DecalGeometry(mesh, point, orientation, size);

    const positions = newDecalGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const vertex = new THREE.Vector3(positions.getX(i), positions.getY(i), positions.getZ(i));
      vertex.add(normal.clone().multiplyScalar(0.0005));
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    positions.needsUpdate = true;

    selectedLogo.geometry.dispose();
    selectedLogo.geometry = newDecalGeo;
  };

  // tint a selected element/shape without affecting the model
  const colorElement = (hexColor) => {
    if (!selectedLogo) return;
    selectedLogo.material.color.set(hexColor);
    selectedLogo.userData.elementColor = hexColor; // store so it persists
  };

  // tab definitions shared between desktop and mobile renders
  const tabs = [
    { key: 'elements', label: 'Elements' },
    { key: 'color',    label: 'Color'    },
    { key: 'material', label: 'Material' },
    { key: 'logo',     label: 'Logo'     },
    { key: 'export',   label: 'Export'   },
  ];

  // shared tab content renderer
  const renderTabContent = () => (
    <>
      {activeTab === 'elements' && (
        <ElementsTab
          onElementSelect={handleElementSelect}
          placingElement={placingLogo}
          onCancelPlacement={cancelLogoPlacement}
          selectedLogo={selectedLogo}
          logoScaleUI={logoScaleUI}
          setLogoScaleUI={setLogoScaleUI}
          logoRotationUI={logoRotationUI}
          setLogoRotationUI={setLogoRotationUI}
          isDraggingLogo={isDraggingLogo}
          onDeleteLogo={deleteLogo}
          onResizeLogo={resizeLogo}
          onRotateLogo={rotateLogo}
          onColorElement={colorElement}
        />
      )}
      {activeTab === 'color' && (
        <ColorTab
          presetColors={presetColors}
          onColorChange={changeColor}
          colorPickerRef={colorPickerRef}
        />
      )}
      {activeTab === 'material' && (
        <MaterialTab
          materials={materials}
          currentMaterial={currentMaterial}
          onMaterialChange={changeMaterial}
        />
      )}
      {activeTab === 'logo' && (
        <LogoTab
          onLogoUpload={handleLogoUpload}
          placingLogo={placingLogo}
          onCancelPlacement={cancelLogoPlacement}
          selectedLogo={selectedLogo}
          logoScaleUI={logoScaleUI}
          setLogoScaleUI={setLogoScaleUI}
          logoRotationUI={logoRotationUI}
          setLogoRotationUI={setLogoRotationUI}
          isDraggingLogo={isDraggingLogo}
          onDeleteLogo={deleteLogo}
          onResizeLogo={resizeLogo}
          onRotateLogo={rotateLogo}
        />
      )}
      {activeTab === 'export' && (
        <ExportTab
          designName={designName}
          onDesignNameChange={setDesignName}
          currentMaterial={currentMaterial}
          onSaveToSupabase={handleSave}
          onDownload={handleDownload}
          onScreenshots={handleScreenshots}
          isSaving={isSaving}
        />
      )}
    </>
  );

  return (
    <div className="h-full w-full flex flex-col md:flex-row bg-white">

      {/* ── 3D viewer ─────────────────────────────────────────────────────── */}
      {/*  mobile: fixed height (~45% of viewport)  |  desktop: flex-1       */}
      <div className="relative overflow-hidden h-[45vh] md:h-auto md:flex-1">

        {/* back button overlay */}
        <div className="absolute top-4 left-4 z-10">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 bg-white/90 hover:bg-white rounded-lg shadow-sm transition-all"
          >
            <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="font-medium text-slate-700">Back</span>
          </button>
        </div>

        {/* notification overlay */}
        <Notification message={notification.message} type={notification.type} />

        {/* loading overlay */}
        {loadingProgress < 100 && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-20">
            <div className="bg-white rounded-lg shadow-xl p-8 max-w-sm w-full mx-4">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 text-center">Loading Model</h3>
              <div className="w-full bg-slate-200 rounded-full h-3 mb-3 overflow-hidden">
                <div
                  className="bg-slate-900 h-full transition-all duration-300 ease-out"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
              <p className="text-center text-sm text-slate-600 font-medium">
                {loadingProgress.toFixed(0)}%
              </p>
            </div>
          </div>
        )}

        {/* three.js canvas mount point */}
        <div ref={containerRef} className="w-full h-full" />
      </div>

      {/* ── Editing panel ─────────────────────────────────────────────────── */}
      {/*  mobile: fills remaining viewport below viewer  |  desktop: w-96 sidebar */}
      <div className="flex flex-col bg-white border-t md:border-t-0 md:border-l border-slate-200 md:w-96 md:shadow-2xl flex-1 md:flex-none overflow-hidden">

        {/* tab bar */}
        <div className="border-b border-slate-200 bg-slate-50 flex-shrink-0">
          <div className="flex w-full">
            {tabs.map(({ key, label }) => (
              <button
                key={key}
                style={{ fontSize: '13px' }}
                onClick={() => setActiveTab(key)}
                className={`flex-1 min-w-0 py-3 font-medium transition-colors text-center ${
                  activeTab === key
                    ? 'text-slate-900 border-b-2 border-slate-900 bg-white'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* scrollable tab content */}
        <div className="flex-1 overflow-y-auto">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default ModelEditor;