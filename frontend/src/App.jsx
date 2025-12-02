import React, { useState } from 'react';
import Canvas from './components/Canvas';
import PropertiesPanel from './components/PropertiesPanel';
import { rgbToLab, shapeToRatio, ratioToShape, calculateRectDimensions, calculateShapeAndSizeFromDimensions } from './utils/math';

export default function App() {
  const [rectangles, setRectangles] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [drawingMode, setDrawingMode] = useState(false);
  const [drawingShape, setDrawingShape] = useState(5000); // Default square
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [snapIncrement, setSnapIncrement] = useState(10);

  // Calculator State
  const [calcWidth, setCalcWidth] = useState(800);
  const [calcHeight, setCalcHeight] = useState(400);
  const [calcShape, setCalcShape] = useState(5000);
  const [calcSize, setCalcSize] = useState(300);

  const handleAddRect = (rect) => {
    const newRect = {
      id: Date.now(),
      x: rect.x,
      y: rect.y,
      size: rect.size,
      shape: rect.shape,
      color: { r: 128, g: 128, b: 128 }, // Default gray
      texture: 5000
    };
    setRectangles([...rectangles, newRect]);
    setSelectedId(newRect.id);
    setDrawingMode(false);
  };

  const handleDuplicateRect = () => {
    if (!selectedId) return;
    const rectToDuplicate = rectangles.find(r => r.id === selectedId);
    if (!rectToDuplicate) return;

    const newRect = {
      ...rectToDuplicate,
      id: Date.now(),
      x: rectToDuplicate.x + 20, // Offset slightly so it's visible
      y: rectToDuplicate.y + 20
    };
    setRectangles([...rectangles, newRect]);
    setSelectedId(newRect.id);
  };

  const handleUpdateRect = (id, updates) => {
    setRectangles(rectangles.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const handleExport = () => {
    const lines = rectangles.map((r, i) => {
      const lab = rgbToLab(r.color.r, r.color.g, r.color.b);
      // Format: box0~~5000.97,-21,94.5000.300.800.800
      // box{i}~~{shape}.{l},{a},{b}.{texture}.{size}.{x}.{y}
      return `box${i}~~${r.shape}.${Math.round(lab.l)},${Math.round(lab.a)},${Math.round(lab.b)}.${r.texture}.${Math.round(r.size)}.${Math.round(r.x)}.${Math.round(r.y)}`;
    });

    const text = lines.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      alert('Exported data copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy: ', err);
      alert('Failed to copy to clipboard.');
    });
  };

  const selectedRect = rectangles.find(r => r.id === selectedId);

  // Calculator Logic
  const calcRatio = calcWidth / calcHeight;
  const calcShapeResult = ratioToShape(calcRatio);

  // Reverse Calc: Shape + Size -> W/H
  const { width: calcReverseW, height: calcReverseH } = calculateRectDimensions(calcSize, calcShape);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100vh' }}>
      <div className="panel" style={{ width: '250px', borderRight: '1px solid #333' }}>
        <h3>ZooPainter</h3>

        <div className="control-group">
          <label>Tools</label>
          <button
            onClick={() => setDrawingMode(!drawingMode)}
            style={{
              backgroundColor: drawingMode ? 'var(--primary-color)' : '',
              color: drawingMode ? '#000' : ''
            }}
          >
            {drawingMode ? 'Cancel Drawing' : 'Draw Rectangle'}
          </button>
          <div style={{ fontSize: '0.8em', marginTop: '5px' }}>
            Mode: {drawingMode ? 'Click & Drag' : 'Select'}
          </div>
        </div>

        <div className="control-group">
          <label>Drawing Shape Lock</label>
          <select
            value={drawingShape}
            onChange={(e) => setDrawingShape(parseInt(e.target.value))}
            style={{ width: '100%', padding: '8px', background: '#333', color: '#fff', border: '1px solid #444' }}
          >
            <option value={5000}>Square (1:1)</option>
            <option value={2500}>Wide (2:1)</option>
            <option value={7500}>Tall (1:2)</option>
            <option value={1000}>Very Wide (5:1)</option>
            <option value={9000}>Very Tall (1:5)</option>
            {/* Free aspect ratio would require different logic in Canvas, 
                            currently we lock to a shape. 
                            To support "Free", we'd need to calculate shape from drag dimensions.
                        */}
          </select>
        </div>

        <div className="control-group">
          <label>Snap to Grid</label>
          <div className="control-row">
            <input
              type="checkbox"
              checked={snapEnabled}
              onChange={(e) => setSnapEnabled(e.target.checked)}
            />
            <label onClick={() => setSnapEnabled(!snapEnabled)}>Enable</label>

            <select
              value={snapIncrement}
              onChange={(e) => setSnapIncrement(parseInt(e.target.value))}
              disabled={!snapEnabled}
              style={{ marginLeft: 'auto', padding: '4px', background: '#333', color: '#fff', border: '1px solid #444' }}
            >
              <option value={5}>5px</option>
              <option value={10}>10px</option>
              <option value={20}>20px</option>
              <option value={50}>50px</option>
            </select>
          </div>
        </div>

        <hr style={{ width: '100%', borderColor: '#333' }} />

        {/* Calculators */}
        <div className="control-group">
          <label>Aspect Ratio Calc</label>
          <div className="control-row">
            <input
              type="number"
              placeholder="W"
              value={calcWidth}
              onChange={(e) => setCalcWidth(parseInt(e.target.value))}
              style={{ width: '60px' }}
            />
            <span>x</span>
            <input
              type="number"
              placeholder="H"
              value={calcHeight}
              onChange={(e) => setCalcHeight(parseInt(e.target.value))}
              style={{ width: '60px' }}
            />
          </div>
          <div style={{ fontSize: '0.8em', color: '#aaa' }}>
            → Shape: {Math.round(calcShapeResult)}<br />
            → Ratio: {calcRatio.toFixed(2)}:1
          </div>
          {selectedRect && (
            <button
              style={{ fontSize: '0.8em', marginTop: '5px' }}
              onClick={() => handleUpdateRect(selectedRect.id, { shape: Math.round(calcShapeResult) })}
            >
              Apply to Selected
            </button>
          )}
        </div>

        <div className="control-group">
          <label>Reverse Calc</label>
          <div className="control-row">
            <label>Shape</label>
            <input
              type="number"
              value={calcShape}
              onChange={(e) => setCalcShape(parseInt(e.target.value))}
              style={{ width: '60px' }}
            />
          </div>
          <div className="control-row">
            <label>Size</label>
            <input
              type="number"
              value={calcSize}
              onChange={(e) => setCalcSize(parseInt(e.target.value))}
              style={{ width: '60px' }}
            />
          </div>
          <div style={{ fontSize: '0.8em', color: '#aaa' }}>
            → W: ~{Math.round(calcReverseW)}px<br />
            → H: ~{Math.round(calcReverseH)}px
          </div>
        </div>

        <div style={{ marginTop: 'auto', fontSize: '0.8em', color: '#666' }}>
          {rectangles.length} Rectangles
        </div>
      </div>

      <Canvas
        rectangles={rectangles}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onUpdate={handleUpdateRect}
        onAdd={handleAddRect}
        drawingMode={drawingMode}
        drawingShape={drawingShape}
        zoom={zoom}
        pan={pan}
        setPan={setPan}
        setZoom={setZoom}
        snapEnabled={snapEnabled}
        snapIncrement={snapIncrement}
      />

      <PropertiesPanel
        selectedRect={selectedRect}
        onUpdate={handleUpdateRect}
        onExport={handleExport}
        onDuplicate={handleDuplicateRect}
      />
    </div>
  );
}
