import { EngineInfo } from '../types/dgs';

export const INITIAL_ENGINES: EngineInfo[] = [
  {
    id: 'native-canvas',
    name: 'Native Canvas 2D Engine',
    category: 'Raster analysis & compositing',
    version: 'HTML5 Canvas',
    connectionType: 'Native',
    supportedOperations: [
      'Brightness & contrast',
      'Binary / adaptive threshold',
      'Sobel edge preview',
      'Morphological erode & dilate',
      'Connected-component contour scan',
      'Masked artwork raster export'
    ],
    dependencies: ['Browser CanvasRenderingContext2D'],
    status: 'Native'
  },
  {
    id: 'native-svg',
    name: 'Native SVG Vector Engine',
    category: 'Geometry & pattern vector CAD',
    version: 'SVG 1.1 / DOM',
    connectionType: 'Native',
    supportedOperations: [
      'SVG closed path sampling',
      'Douglas-Peucker simplification',
      'Polygon winding & validation',
      'Bézier handles & path offset',
      'Print boundary & seam visualization'
    ],
    dependencies: ['Browser SVGGeometryElement'],
    status: 'Native'
  },
  {
    id: 'native-spatial',
    name: 'Native Spatial Projection Engine',
    category: '3D panel projection',
    version: 'Perspective / Ortho',
    connectionType: 'Native',
    supportedOperations: [
      '3D panel rotation & explode',
      'Camera presets (Front/Back/Left/Right/Top)',
      'Wireframe, Solid & UV preview',
      'Planar UV island layout'
    ],
    dependencies: ['Browser Canvas / SVG 3D matrix'],
    status: 'Native'
  },
  {
    id: 'opencv',
    name: 'OpenCV.js',
    category: 'Image analysis',
    version: '4.8.0-wasm',
    connectionType: 'WASM',
    supportedOperations: ['Multi-scale Canny', 'Hough lines', 'Morphology kernels', 'Contour hierarchy'],
    dependencies: ['opencv.js'],
    status: 'Not installed'
  },
  {
    id: 'vtracer',
    name: 'VTracer',
    category: 'Vector reconstruction',
    version: '0.6.0',
    connectionType: 'WASM',
    supportedOperations: ['Multi-layer color clustering', 'Hierarchical spline tracing'],
    dependencies: ['vtracer-wasm'],
    status: 'Not installed'
  },
  {
    id: 'paperjs',
    name: 'Paper.js',
    category: 'Geometry editing',
    version: '0.12.17',
    connectionType: 'WASM',
    supportedOperations: ['Exact cubic Bézier booleans', 'Path compound unions', 'Stroke expansion'],
    dependencies: ['paper'],
    status: 'Not installed'
  },
  {
    id: 'fabricjs',
    name: 'Fabric.js',
    category: 'Artwork editing',
    version: '5.3.0',
    connectionType: 'Client Plugin',
    supportedOperations: ['Interactive scene graph', 'SVG object serialization'],
    dependencies: ['fabric'],
    status: 'Not installed'
  },
  {
    id: 'freesewing',
    name: 'FreeSewing',
    category: 'Garment patterns',
    version: '3.0.0',
    connectionType: 'Client Plugin',
    supportedOperations: ['Parametric pattern drafting', 'Automatic grading rules', 'Ease calibration'],
    dependencies: ['@freesewing/core'],
    status: 'Not configured'
  },
  {
    id: 'threejs',
    name: 'Three.js',
    category: '3D rendering',
    version: '0.160.0',
    connectionType: 'Client Plugin',
    supportedOperations: ['WebGL PBR materials', 'GLB/OBJ garment import', 'OrbitControls'],
    dependencies: ['three', '@types/three'],
    status: 'Not installed'
  },
  {
    id: 'shapely',
    name: 'Shapely',
    category: 'Geometry validation',
    version: '2.0.2',
    connectionType: 'Remote Bridge',
    supportedOperations: ['GEOS robust booleans', 'Topological validation', 'Mitered buffers'],
    dependencies: ['Python backend / FastAPI'],
    status: 'Offline'
  },
  {
    id: 'pillow',
    name: 'Pillow',
    category: 'Texture processing',
    version: '10.2.0',
    connectionType: 'Remote Bridge',
    supportedOperations: ['16-bit TIFF export', 'ICC CMYK color conversion'],
    dependencies: ['Python backend / Pillow'],
    status: 'Offline'
  },
  {
    id: 'comfyui',
    name: 'ComfyUI',
    category: 'AI generation',
    version: '0.1.2',
    connectionType: 'Remote Bridge',
    supportedOperations: ['ControlNet pipeline', 'Inpainting with masks', 'SDXL / Flux queue'],
    dependencies: ['ws://127.0.0.1:8188'],
    status: 'Offline',
    endpointUrl: 'ws://127.0.0.1:8188'
  },
  {
    id: 'sam2',
    name: 'SAM 2',
    category: 'Region segmentation',
    version: '2.0',
    connectionType: 'Remote Bridge',
    supportedOperations: ['Zero-shot mask segmentation', 'Point/box prompt tracking'],
    dependencies: ['PyTorch / SAM2 server'],
    status: 'Offline'
  },
  {
    id: 'xatlas',
    name: 'xatlas',
    category: 'UV generation',
    version: '0.4.0',
    connectionType: 'WASM',
    supportedOperations: ['Triangle mesh parameterization', 'Atlas chart packing'],
    dependencies: ['xatlas-wasm'],
    status: 'Not installed'
  },
  {
    id: 'blender',
    name: 'Blender',
    category: 'Garment construction',
    version: '4.1.0',
    connectionType: 'Remote Bridge',
    supportedOperations: ['.slategarment live import', 'Armature binding', 'Modifier stack'],
    dependencies: ['Blender Add-on bridge'],
    status: 'Not configured'
  },
  {
    id: 'slate',
    name: 'Slate Clothing Studio',
    category: 'Sewing',
    version: '1.2.0',
    connectionType: 'Client Plugin',
    supportedOperations: ['Virtual stitch tension', 'Seam edge subdivision'],
    dependencies: ['slate-clothing-pattern'],
    status: 'Not configured'
  },
  {
    id: 'blendercloth',
    name: 'Blender Cloth Physics',
    category: 'Cloth simulation',
    version: '4.1.0',
    connectionType: 'Remote Bridge',
    supportedOperations: ['XPBD pressure simulation', 'Self-collision solver', 'Gravity draping'],
    dependencies: ['Blender Python API'],
    status: 'Not configured'
  }
];
