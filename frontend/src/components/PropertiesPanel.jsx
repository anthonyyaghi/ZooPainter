import React, { useState, useEffect } from 'react';
import { shapeToRatio, ratioToShape, labToRgb, rgbToLab, calculateRectDimensions, calculateShapeAndSizeFromDimensions } from '../utils/math';

export default function PropertiesPanel({ selectedRect, onUpdate, onExport, onDuplicate, onDelete }) {
    if (!selectedRect) {
        return (
            <div className="panel" style={{ width: '300px' }}>
                <h3>Properties</h3>
                <p style={{ color: '#888' }}>Select a rectangle to edit properties.</p>
                <div style={{ marginTop: 'auto' }}>
                    <button onClick={onExport} style={{ width: '100%' }}>Export All</button>
                </div>
            </div>
        );
    }

    const ratio = shapeToRatio(selectedRect.shape);
    const rgb = selectedRect.color; // stored as rgb object {r,g,b}
    const lab = rgbToLab(rgb.r, rgb.g, rgb.b);

    const handleShapeChange = (val) => {
        onUpdate(selectedRect.id, { shape: parseInt(val) });
    };

    const handleSizeChange = (val) => {
        onUpdate(selectedRect.id, { size: parseInt(val) });
    };

    const handlePosChange = (key, val) => {
        onUpdate(selectedRect.id, { [key]: parseInt(val) });
    };

    const handleLabChange = (key, val) => {
        const newLab = { ...lab, [key]: parseInt(val) };
        const newRgb = labToRgb(newLab.l, newLab.a, newLab.b);
        onUpdate(selectedRect.id, { color: newRgb });
    };

    // Calculate current dimensions for display
    const { width, height } = calculateRectDimensions(selectedRect.size, selectedRect.shape);

    const handleDimensionChange = (newWidth, newHeight) => {
        const { shape, size } = calculateShapeAndSizeFromDimensions(newWidth, newHeight);
        onUpdate(selectedRect.id, { shape, size });
    };

    return (
        <div className="panel" style={{ width: '300px' }}>
            <h3>Properties</h3>

            <div className="control-group">
                <label>Shape (Aspect Ratio)</label>
                <div className="control-row">
                    <input
                        type="range"
                        min="0"
                        max="10000"
                        value={selectedRect.shape}
                        onChange={(e) => handleShapeChange(e.target.value)}
                    />
                    <input
                        type="number"
                        value={selectedRect.shape}
                        onChange={(e) => handleShapeChange(e.target.value)}
                        style={{ width: '60px' }}
                    />
                </div>
                <div style={{ fontSize: '0.8em', color: '#888' }}>
                    Ratio: {ratio.toFixed(2)}:1
                </div>
                <div className="preset-grid">
                    <button className="preset-btn" onClick={() => handleShapeChange(1000)}>V.Wide</button>
                    <button className="preset-btn" onClick={() => handleShapeChange(2500)}>Wide</button>
                    <button className="preset-btn" onClick={() => handleShapeChange(5000)}>Square</button>
                    <button className="preset-btn" onClick={() => handleShapeChange(7500)}>Tall</button>
                    <button className="preset-btn" onClick={() => handleShapeChange(9000)}>V.Tall</button>
                </div>

                {/* Visual Preview of Shape */}
                <div style={{
                    width: '100%',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#222',
                    marginTop: '10px',
                    borderRadius: '4px'
                }}>
                    <div style={{
                        width: ratio >= 1 ? '40px' : `${40 * ratio}px`,
                        height: ratio <= 1 ? '40px' : `${40 / ratio}px`,
                        background: '#fff'
                    }} />
                </div>
            </div>

            <div className="control-group">
                <label>Color (LAB)</label>
                <div className="control-row">
                    <div className="color-preview" style={{ backgroundColor: `rgb(${rgb.r},${rgb.g},${rgb.b})` }} />
                    <input
                        type="color"
                        value={`#${((1 << 24) + (rgb.r << 16) + (rgb.g << 8) + rgb.b).toString(16).slice(1)}`}
                        onChange={(e) => {
                            const hex = e.target.value;
                            const r = parseInt(hex.slice(1, 3), 16);
                            const g = parseInt(hex.slice(3, 5), 16);
                            const b = parseInt(hex.slice(5, 7), 16);
                            onUpdate(selectedRect.id, { color: { r, g, b } });
                        }}
                        style={{ marginLeft: '10px', cursor: 'pointer' }}
                    />
                    <div style={{ fontSize: '0.8em', marginLeft: 'auto' }}>
                        RGB: {rgb.r}, {rgb.g}, {rgb.b}
                    </div>
                </div>
                <div className="control-row">
                    <label>L</label>
                    <input type="number" value={Math.round(lab.l)} onChange={(e) => handleLabChange('l', e.target.value)} />
                </div>
                <div className="control-row">
                    <label>A</label>
                    <input type="number" value={Math.round(lab.a)} onChange={(e) => handleLabChange('a', e.target.value)} />
                </div>
                <div className="control-row">
                    <label>B</label>
                    <input type="number" value={Math.round(lab.b)} onChange={(e) => handleLabChange('b', e.target.value)} />
                </div>
            </div>

            <div className="control-group">
                <label>Dimensions</label>
                <div className="control-row">
                    <label>W</label>
                    <input
                        type="number"
                        value={width}
                        onChange={(e) => handleDimensionChange(parseInt(e.target.value) || 0, height)}
                        style={{ width: '80px' }}
                    />
                </div>
                <div className="control-row">
                    <label>H</label>
                    <input
                        type="number"
                        value={height}
                        onChange={(e) => handleDimensionChange(width, parseInt(e.target.value) || 0)}
                        style={{ width: '80px' }}
                    />
                </div>
            </div>

            <div className="control-group">
                <label>Size</label>
                <input
                    type="range"
                    min="1"
                    max="1000"
                    value={selectedRect.size}
                    onChange={(e) => handleSizeChange(e.target.value)}
                />
                <input
                    type="number"
                    value={selectedRect.size}
                    onChange={(e) => handleSizeChange(e.target.value)}
                />
            </div>

            <div className="control-group">
                <label>Position</label>
                <div className="control-row">
                    <label>X</label>
                    <input type="number" value={Math.round(selectedRect.x)} onChange={(e) => handlePosChange('x', e.target.value)} />
                </div>
                <div className="control-row">
                    <label>Y</label>
                    <input type="number" value={Math.round(selectedRect.y)} onChange={(e) => handlePosChange('y', e.target.value)} />
                </div>
            </div>

            <div className="control-group">
                <label>Texture</label>
                <input
                    type="number"
                    value={selectedRect.texture || 0}
                    onChange={(e) => onUpdate(selectedRect.id, { texture: parseInt(e.target.value) })}
                />
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button onClick={onDuplicate} style={{ width: '100%' }}>Duplicate Selected</button>
                <button onClick={onDelete} style={{ width: '100%', backgroundColor: '#d32f2f', color: 'white' }}>Delete</button>
                <button onClick={onExport} style={{ width: '100%' }}>Export All</button>
            </div>
        </div>
    );
}
