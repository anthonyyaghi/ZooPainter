/**
 * Converts a shape value (0-10000) to an aspect ratio (width / height).
 * 
 * Shape Value Mapping:
 * 0     -> Infinity:1 (Very Wide)
 * 2500  -> 2:1 (Wide)
 * 5000  -> 1:1 (Square)
 * 7500  -> 1:2 (Tall)
 * 10000 -> 1:Infinity (Very Tall)
 * 
 * We can map this using a logarithmic scale or a piecewise linear function.
 * Let's use a continuous function that passes through these points.
 * 
 * 5000 -> 1
 * 2500 -> 2
 * 7500 -> 0.5
 * 
 * It looks like:
 * Ratio = 2 ^ ((5000 - Shape) / 2500)
 * 
 * Check:
 * Shape = 5000 -> 2^0 = 1 (Correct)
 * Shape = 2500 -> 2^1 = 2 (Correct)
 * Shape = 7500 -> 2^-1 = 0.5 (Correct)
 * Shape = 0    -> 2^2 = 4 (Close to 5:1, actually 4:1)
 * Shape = 10000 -> 2^-2 = 0.25 (1:4)
 * 
 * The prompt says:
 * Very Wide (1000) -> 5:1
 * Very Tall (9000) -> 1:5
 * 
 * Let's adjust the base or the formula.
 * If we want 1000 -> 5, then 5 = Base ^ ((5000 - 1000) / Scale)
 * If Scale = 2500, then 5 = Base ^ (4000/2500) = Base ^ 1.6
 * 
 * Let's stick to the prompt's specific points and interpolate or use the formula that fits best.
 * The prompt says:
 * 0 -> Inf
 * 2500 -> 2:1
 * 5000 -> 1:1
 * 7500 -> 1:2
 * 10000 -> 1:Inf
 * 
 * Let's use the power formula: Ratio = 2 ^ ((5000 - Shape) / 2500)
 * It gives 4:1 at 0 and 1:4 at 10000.
 * The prompt mentions 5:1 at 1000.
 * Let's try to fit a slightly different curve if needed, but the power law is smooth and symmetric.
 * Let's use Ratio = 10 ^ ((5000 - Shape) / 5000 * log10(MaxRatio))
 * If MaxRatio is 10 (at shape 0), then Ratio = 10 ^ ((5000 - Shape) / 5000)
 * Shape 5000 -> 10^0 = 1
 * Shape 0 -> 10^1 = 10
 * Shape 10000 -> 10^-1 = 0.1 (1:10)
 * Shape 2500 -> 10^0.5 = 3.16 (Too wide, we want 2)
 * 
 * Let's stick to the power of 2 for simplicity as it hits the 2:1 and 1:2 marks exactly, which are common.
 * Ratio = 2 ^ ((5000 - Shape) / 2500)
 */
/**
 * Converts a shape value (0-10000) to an aspect ratio (width / height).
 * Based on the C# logic provided:
 * t = shape / 10000
 * If t < 0.5: Height scaled by 2t, Width unscaled -> Ratio = 1 / (2t)
 * If t > 0.5: Width scaled by 2(1-t), Height unscaled -> Ratio = 2(1-t)
 */
export function shapeToRatio(shape) {
    shape = Math.max(0, Math.min(10000, shape));
    if (shape > 9950) shape = 10000;

    const t = shape / 10000;

    if (t < 0.5) {
        if (t === 0) return 100; // Infinity
        return 1 / (2 * t);
    } else {
        return 2 * (1 - t);
    }
}

export function ratioToShape(ratio) {
    if (ratio <= 0) return 10000;

    // If Ratio > 1 (Wide) -> t > 0.5
    // Ratio = 2(1-t) -> Ratio/2 = 1-t -> t = 1 - Ratio/2
    if (ratio >= 1) {
        const t = 1 - ratio / 2;
        // If ratio is very large (e.g. 100), t becomes negative.
        // Wait, if Ratio > 2, then t < 0.
        // The formula Ratio = 2(1-t) only gives Ratios between 0 and 1 (since t > 0.5).
        // Wait.
        // If t > 0.5 (0.5 to 1.0):
        // t=0.5 -> Ratio = 2(0.5) = 1.
        // t=1.0 -> Ratio = 2(0) = 0.
        // So t > 0.5 covers Ratios 0 to 1 (Tall).

        // If t < 0.5 (0.0 to 0.5):
        // t=0.5 -> Ratio = 1/1 = 1.
        // t=0.0 -> Ratio = Inf.
        // So t < 0.5 covers Ratios 1 to Inf (Wide).

        // My previous analysis was swapped?
        // Let's re-read C#:
        // if (t < 0.5f) height = (int)(height * t * 2); -> Height is reduced. Width is full. Ratio = W/H = Large. (Wide)
        // else if (t > 0.5f) width = (int)(width * (1 - t) * 2); -> Width is reduced. Height is full. Ratio = W/H = Small. (Tall)

        // So:
        // Ratio >= 1 (Wide) -> t <= 0.5
        // Ratio = 1 / (2t) -> 2t = 1/Ratio -> t = 1 / (2*Ratio)

        // Ratio < 1 (Tall) -> t > 0.5
        // Ratio = 2(1-t) -> Ratio/2 = 1-t -> t = 1 - Ratio/2
    }

    if (ratio >= 1) {
        const t = 1 / (2 * ratio);
        return Math.round(t * 10000);
    } else {
        const t = 1 - ratio / 2;
        return Math.round(t * 10000);
    }
}

export function calculateRectDimensions(size, shape) {
    const fieldWidth = 2000;
    const fieldHeight = 2000;
    const powerVal = 1.6507;

    if (shape > 9950) shape = 10000;

    let area = Math.pow(size, powerVal);
    area = Math.max(area, 0);

    const scaleFactor = Math.sqrt(area / (fieldWidth * fieldHeight));

    let width = fieldWidth * scaleFactor;
    let height = fieldHeight * scaleFactor;

    const t = shape / 10000;

    if (t < 0.5) {
        height = height * t * 2;
    } else if (t > 0.5) {
        width = width * (1 - t) * 2;
    }

    return {
        width: Math.round(width),
        height: Math.round(height)
    };
}

export function calculateShapeAndSizeFromDimensions(width, height) {
    const fieldWidth = 2000;
    const fieldHeight = 2000;
    const powerVal = 1.6507;

    const ratio = width / height;
    let shape, scaleFactor;

    if (ratio >= 1) {
        // Wide: t <= 0.5
        // Ratio = 1 / (2t) -> t = 1 / (2*Ratio)
        const t = 1 / (2 * ratio);
        shape = t * 10000;

        // In this case (t < 0.5), width is unscaled (width = fieldWidth * scaleFactor)
        // So scaleFactor = width / fieldWidth
        scaleFactor = width / fieldWidth;
    } else {
        // Tall: t > 0.5
        // Ratio = 2(1-t) -> t = 1 - Ratio/2
        const t = 1 - ratio / 2;
        shape = t * 10000;

        // In this case (t > 0.5), height is unscaled (height = fieldHeight * scaleFactor)
        // So scaleFactor = height / fieldHeight
        scaleFactor = height / fieldHeight;
    }

    // area = scaleFactor^2 * (fieldWidth * fieldHeight)
    // area = Size ^ powerVal -> Size = area ^ (1/powerVal)

    const area = Math.pow(scaleFactor, 2) * (fieldWidth * fieldHeight);
    const size = Math.pow(area, 1 / powerVal);

    return {
        shape: Math.round(shape),
        size: Math.round(size)
    };
}

/**
 * LAB to RGB conversion
 * Reference: https://en.wikipedia.org/wiki/CIELAB_color_space#Coordinate_conversions
 * Using D65 standard illuminant.
 */
export function labToRgb(l, a, b) {
    let y = (l + 16) / 116;
    let x = a / 500 + y;
    let z = y - b / 200;

    const xn = 95.047;
    const yn = 100.000;
    const zn = 108.883;

    const delta = 6 / 29;

    const f = (t) => {
        if (t > delta) return t * t * t;
        return 3 * delta * delta * (t - 4 / 29);
    };

    x = xn * f(x);
    y = yn * f(y);
    z = zn * f(z);

    // XYZ to RGB
    let r = x * 3.2406 + y * -1.5372 + z * -0.4986;
    let g = x * -0.9689 + y * 1.8758 + z * 0.0415;
    let bl = x * 0.0557 + y * -0.2040 + z * 1.0570;

    const clip = (v) => {
        v = v / 100;
        if (v > 0.0031308) return 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
        return 12.92 * v;
    };

    r = Math.round(Math.max(0, Math.min(1, clip(r))) * 255);
    g = Math.round(Math.max(0, Math.min(1, clip(g))) * 255);
    bl = Math.round(Math.max(0, Math.min(1, clip(bl))) * 255);

    return { r, g, b: bl };
}

export function rgbToLab(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;

    r = (r > 0.04045) ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
    g = (g > 0.04045) ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
    b = (b > 0.04045) ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;

    r *= 100;
    g *= 100;
    b *= 100;

    let x = r * 0.4124 + g * 0.3576 + b * 0.1805;
    let y = r * 0.2126 + g * 0.7152 + b * 0.0722;
    let z = r * 0.0193 + g * 0.1192 + b * 0.9505;

    const xn = 95.047;
    const yn = 100.000;
    const zn = 108.883;

    x /= xn;
    y /= yn;
    z /= zn;

    const f = (t) => {
        if (t > 0.008856) return Math.pow(t, 1 / 3);
        return (7.787 * t) + (16 / 116);
    };

    const lVal = (116 * f(y)) - 16;
    const aVal = 500 * (f(x) - f(y));
    const bVal = 200 * (f(y) - f(z));

    return { l: lVal, a: aVal, b: bVal };
}
