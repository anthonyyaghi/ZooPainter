import React, { useRef, useEffect, useState } from 'react';
import { shapeToRatio, calculateRectDimensions, calculateShapeAndSizeFromDimensions } from '../utils/math';

const GRID_SIZE = 2000;
const MAJOR_GRID_STEP = 100;
const MINOR_GRID_STEP = 20;

export default function Canvas({
    rectangles,
    selectedId,
    onSelect,
    onUpdate,
    onAdd,
    drawingMode,
    drawingShape,
    zoom,
    pan,
    setPan,
    setZoom,
    snapEnabled,
    snapIncrement
}) {
    const canvasRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [initialRectPos, setInitialRectPos] = useState(null);
    const [currentRect, setCurrentRect] = useState(null); // For drawing new rect
    const [interactionState, setInteractionState] = useState('idle'); // idle, panning, drawing, moving, resizing

    const snap = (val) => {
        if (!snapEnabled) return val;
        return Math.round(val / snapIncrement) * snapIncrement;
    };

    // Convert screen coordinates to world coordinates
    const screenToWorld = (sx, sy) => {
        return {
            x: (sx - pan.x) / zoom,
            y: (sy - pan.y) / zoom
        };
    };

    // Convert world coordinates to screen coordinates
    const worldToScreen = (wx, wy) => {
        return {
            x: wx * zoom + pan.x,
            y: wy * zoom + pan.y
        };
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let animationFrameId;

        const render = () => {
            const width = canvas.width;
            const height = canvas.height;

            // Clear canvas
            ctx.fillStyle = '#121212';
            ctx.fillRect(0, 0, width, height);

            // Draw Grid
            ctx.save();
            ctx.translate(pan.x, pan.y);
            ctx.scale(zoom, zoom);

            // Draw Minor Grid
            ctx.beginPath();
            ctx.strokeStyle = '#2a2a2a';
            ctx.lineWidth = 1 / zoom;
            for (let x = 0; x <= GRID_SIZE; x += MINOR_GRID_STEP) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, GRID_SIZE);
            }
            for (let y = 0; y <= GRID_SIZE; y += MINOR_GRID_STEP) {
                ctx.moveTo(0, y);
                ctx.lineTo(GRID_SIZE, y);
            }
            ctx.stroke();

            // Draw Major Grid
            ctx.beginPath();
            ctx.strokeStyle = '#444444';
            ctx.lineWidth = 2 / zoom;
            for (let x = 0; x <= GRID_SIZE; x += MAJOR_GRID_STEP) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, GRID_SIZE);
            }
            for (let y = 0; y <= GRID_SIZE; y += MAJOR_GRID_STEP) {
                ctx.moveTo(0, y);
                ctx.lineTo(GRID_SIZE, y);
            }
            ctx.stroke();

            // Draw Rectangles
            rectangles.forEach(rect => {
                const { width: w, height: h } = calculateRectDimensions(rect.size, rect.shape);

                ctx.fillStyle = `rgb(${rect.color.r}, ${rect.color.g}, ${rect.color.b})`;
                ctx.fillRect(rect.x, rect.y, w, h);

                if (rect.id === selectedId) {
                    ctx.strokeStyle = '#bb86fc';
                    ctx.lineWidth = 2 / zoom;
                    ctx.strokeRect(rect.x, rect.y, w, h);
                }
            });

            // Draw current drawing rect
            if (currentRect) {
                const { width: w, height: h } = calculateRectDimensions(currentRect.size, currentRect.shape);

                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.fillRect(currentRect.x, currentRect.y, w, h);
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1 / zoom;
                ctx.strokeRect(currentRect.x, currentRect.y, w, h);
            }

            ctx.restore();
            animationFrameId = requestAnimationFrame(render);
        };

        render();
        return () => cancelAnimationFrame(animationFrameId);
    }, [rectangles, selectedId, pan, zoom, currentRect]);

    const handleMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const worldPos = screenToWorld(sx, sy);

        if (e.button === 1 || (e.button === 0 && e.altKey)) { // Middle click or Alt+Click to pan
            setInteractionState('panning');
            setDragStart({ x: sx, y: sy });
            return;
        }

        if (drawingMode) {
            setInteractionState('drawing');
            setDragStart(worldPos);
            setCurrentRect({
                x: worldPos.x,
                y: worldPos.y,
                size: 0,
                shape: drawingShape
            });
            return;
        }

        // Hit testing for selection
        // Reverse iterate to select top-most
        let hit = null;
        for (let i = rectangles.length - 1; i >= 0; i--) {
            const r = rectangles[i];
            const { width: w, height: h } = calculateRectDimensions(r.size, r.shape);

            if (worldPos.x >= r.x && worldPos.x <= r.x + w &&
                worldPos.y >= r.y && worldPos.y <= r.y + h) {
                hit = r;
                break;
            }
        }

        if (hit) {
            onSelect(hit.id);
            setInteractionState('moving');
            setDragStart(worldPos);
            setInitialRectPos({ x: hit.x, y: hit.y });
        } else {
            onSelect(null);
            setInteractionState('panning'); // Default to pan if clicked on empty space? Or box select?
            setDragStart({ x: sx, y: sy });
        }
    };

    const handleMouseMove = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const worldPos = screenToWorld(sx, sy);

        if (interactionState === 'panning') {
            const dx = sx - dragStart.x;
            const dy = sy - dragStart.y;
            setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
            setDragStart({ x: sx, y: sy });
        } else if (interactionState === 'drawing') {
            const dx = worldPos.x - dragStart.x;
            const dy = worldPos.y - dragStart.y;

            // We need to determine size based on drag distance.
            // If shape is fixed (drawingShape), we need to find the Size that fits the drag.
            // But calculateRectDimensions takes Size + Shape -> W, H.
            // We have W, H (roughly) from drag.

            const w = Math.abs(dx);
            const h = Math.abs(dy);

            // If we are locked to a shape, we should enforce the ratio.
            const targetRatio = shapeToRatio(drawingShape);

            // Adjust w/h to match ratio
            let finalW = w;
            let finalH = h;

            if (w / h > targetRatio) {
                // Too wide, limit width
                finalW = h * targetRatio;
            } else {
                // Too tall, limit height
                finalH = w / targetRatio;
            }

            // Now back-calculate Size from finalW, finalH using the new logic.
            // We can use calculateShapeAndSizeFromDimensions, but we want to force the Shape.
            // calculateShapeAndSizeFromDimensions derives Shape from Ratio.
            // Since we enforced Ratio, the derived Shape should match drawingShape (roughly).

            const { size } = calculateShapeAndSizeFromDimensions(finalW, finalH);

            // Recalculate exact W/H from the derived Size and fixed Shape to be precise
            const { width: exactW, height: exactH } = calculateRectDimensions(size, drawingShape);

            const snappedW = snap(exactW);
            // If we snap W, we should adjust Size again?
            // Or just snap the resulting position?
            // Let's just snap the position for now as per previous logic, 
            // but maybe we should snap the dimensions if possible.

            // Let's stick to the previous approach: Calculate Size, then get W/H.

            let newX = dragStart.x;
            let newY = dragStart.y;

            if (snapEnabled) {
                newX = snap(newX);
                newY = snap(newY);
            }

            if (dx < 0) newX -= exactW;
            if (dy < 0) newY -= exactH;

            setCurrentRect(prev => ({
                ...prev,
                size: size,
                x: newX,
                y: newY
            }));

        } else if (interactionState === 'moving' && selectedId && initialRectPos) {
            const dx = worldPos.x - dragStart.x;
            const dy = worldPos.y - dragStart.y;

            let newX = initialRectPos.x + dx;
            let newY = initialRectPos.y + dy;

            if (snapEnabled) {
                newX = snap(newX);
                newY = snap(newY);
            }

            onUpdate(selectedId, {
                x: newX,
                y: newY
            });
        }
    };

    const handleMouseUp = () => {
        if (interactionState === 'drawing' && currentRect) {
            onAdd(currentRect);
            setCurrentRect(null);
        }
        setInteractionState('idle');
    };

    const handleWheel = (e) => {
        e.preventDefault();
        const scale = e.deltaY > 0 ? 0.9 : 1.1;
        const newZoom = Math.max(0.25, Math.min(4, zoom * scale));

        // Zoom towards mouse pointer
        const rect = canvasRef.current.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        const worldPos = screenToWorld(sx, sy);

        // newPan such that worldPos projects to same sx, sy
        // sx = worldPos.x * newZoom + newPan.x
        // newPan.x = sx - worldPos.x * newZoom

        setPan({
            x: sx - worldPos.x * newZoom,
            y: sy - worldPos.y * newZoom
        });
        setZoom(newZoom);
    };

    return (
        <div className="canvas-container">
            <canvas
                ref={canvasRef}
                width={window.innerWidth - 300} // Subtract panel width
                height={window.innerHeight}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
            />
            <div className="overlay">
                <div>Zoom: {Math.round(zoom * 100)}%</div>
                <div>Pan: {Math.round(pan.x)}, {Math.round(pan.y)}</div>
            </div>
        </div>
    );
}
