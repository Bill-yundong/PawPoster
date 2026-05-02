/// <reference lib="webworker" />

interface WorkerMessage {
  type: 'processImage' | 'detectSaliency' | 'autoCrop' | 'extractColors';
  payload: {
    imageData: ImageData;
    targetWidth?: number;
    targetHeight?: number;
    aspectRatio?: number;
  };
}

interface WorkerResponse {
  type: 'success' | 'error' | 'progress';
  payload?: {
    saliencyMap?: ImageData;
    cropRegion?: { x: number; y: number; width: number; height: number };
    dominantColors?: string[];
  };
  error?: string;
  progress?: number;
}

const grayscale = (imageData: ImageData): ImageData => {
  const data = new Uint8ClampedArray(imageData.data);
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
  
  return {
    data,
    width: imageData.width,
    height: imageData.height,
  };
};

const gaussianBlur = (imageData: ImageData, radius: number = 2): ImageData => {
  const { width, height, data } = imageData;
  const outputData = new Uint8ClampedArray(data);
  const weight = (r: number) => Math.exp(-(r * r) / (2 * radius * radius));
  
  for (let channel = 0; channel < 3; channel++) {
    const tempData = new Uint8ClampedArray(data);
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let totalWeight = 0;
        
        for (let ky = -radius; ky <= radius; ky++) {
          for (let kx = -radius; kx <= radius; kx++) {
            const px = Math.max(0, Math.min(width - 1, x + kx));
            const py = Math.max(0, Math.min(height - 1, y + ky));
            const w = weight(Math.sqrt(kx * kx + ky * ky));
            
            sum += tempData[(py * width + px) * 4 + channel] * w;
            totalWeight += w;
          }
        }
        
        outputData[(y * width + x) * 4 + channel] = Math.round(sum / totalWeight);
      }
    }
  }
  
  return { data: outputData, width, height };
};

const computeSaliency = (imageData: ImageData): ImageData => {
  const { width, height } = imageData;
  const saliencyData = new Uint8ClampedArray(width * height * 4);
  
  const grayData = grayscale(imageData).data;
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const centerGray = grayData[idx];
      
      let saliency = 0;
      let count = 0;
      const windowSize = Math.min(15, Math.floor(Math.min(width, height) / 10));
      
      for (let ky = -windowSize; ky <= windowSize; ky++) {
        for (let kx = -windowSize; kx <= windowSize; kx++) {
          const px = Math.max(0, Math.min(width - 1, x + kx));
          const py = Math.max(0, Math.min(height - 1, y + ky));
          const neighborIdx = (py * width + px) * 4;
          
          saliency += Math.abs(centerGray - grayData[neighborIdx]);
          count++;
        }
      }
      
      const value = Math.min(255, Math.round((saliency / count) * 2));
      
      saliencyData[idx] = value;
      saliencyData[idx + 1] = value;
      saliencyData[idx + 2] = value;
      saliencyData[idx + 3] = 255;
    }
  }
  
  return { data: saliencyData, width, height };
};

const findOptimalCrop = (
  saliencyMap: ImageData,
  targetWidth: number,
  targetHeight: number
): { x: number; y: number; width: number; height: number } => {
  const { width: imgWidth, height: imgHeight, data } = saliencyMap;
  
  const aspectRatio = targetWidth / targetHeight;
  
  let cropWidth: number, cropHeight: number;
  if (imgWidth / imgHeight > aspectRatio) {
    cropHeight = imgHeight;
    cropWidth = Math.round(imgHeight * aspectRatio);
  } else {
    cropWidth = imgWidth;
    cropHeight = Math.round(imgWidth / aspectRatio);
  }
  
  const saliencyScores: number[][] = [];
  for (let y = 0; y < imgHeight; y++) {
    saliencyScores[y] = [];
    for (let x = 0; x < imgWidth; x++) {
      const idx = (y * imgWidth + x) * 4;
      saliencyScores[y][x] = data[idx] / 255;
    }
  }
  
  const integralImage: number[][] = [];
  for (let y = 0; y <= imgHeight; y++) {
    integralImage[y] = new Array(imgWidth + 1).fill(0);
  }
  
  for (let y = 0; y < imgHeight; y++) {
    let rowSum = 0;
    for (let x = 0; x < imgWidth; x++) {
      rowSum += saliencyScores[y][x];
      integralImage[y + 1][x + 1] = integralImage[y][x + 1] + rowSum;
    }
  }
  
  const getRegionSum = (x1: number, y1: number, x2: number, y2: number): number => {
    return integralImage[y2 + 1][x2 + 1] - 
           integralImage[y1][x2 + 1] - 
           integralImage[y2 + 1][x1] + 
           integralImage[y1][x1];
  };
  
  let bestX = 0, bestY = 0;
  let bestScore = -Infinity;
  
  const stepX = Math.max(1, Math.floor(cropWidth / 20));
  const stepY = Math.max(1, Math.floor(cropHeight / 20));
  
  for (let y = 0; y <= imgHeight - cropHeight; y += stepY) {
    for (let x = 0; x <= imgWidth - cropWidth; x += stepX) {
      const score = getRegionSum(x, y, x + cropWidth - 1, y + cropHeight - 1);
      
      const centerX = x + cropWidth / 2;
      const centerY = y + cropHeight / 2;
      const imgCenterX = imgWidth / 2;
      const imgCenterY = imgHeight / 2;
      
      const centerBias = 1 - (
        Math.abs(centerX - imgCenterX) / imgWidth +
        Math.abs(centerY - imgCenterY) / imgHeight
      ) * 0.3;
      
      const finalScore = score * centerBias;
      
      if (finalScore > bestScore) {
        bestScore = finalScore;
        bestX = x;
        bestY = y;
      }
    }
  }
  
  return {
    x: bestX,
    y: bestY,
    width: cropWidth,
    height: cropHeight,
  };
};

const extractDominantColors = (imageData: ImageData, numColors: number = 5): string[] => {
  const { data, width, height } = imageData;
  const colorCounts: Map<string, number> = new Map();
  
  const step = Math.max(1, Math.floor((width * height) / 1000));
  
  for (let i = 0; i < data.length; i += step * 4) {
    const r = Math.round(data[i] / 32) * 32;
    const g = Math.round(data[i + 1] / 32) * 32;
    const b = Math.round(data[i + 2] / 32) * 32;
    
    const colorKey = `${r},${g},${b}`;
    colorCounts.set(colorKey, (colorCounts.get(colorKey) || 0) + 1);
  }
  
  const sortedColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, numColors)
    .map(([color]) => {
      const [r, g, b] = color.split(',').map(Number);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    });
  
  return sortedColors;
};

const handleMessage = async (message: WorkerMessage) => {
  try {
    const { type, payload } = message;
    
    switch (type) {
      case 'detectSaliency': {
        const saliencyMap = computeSaliency(payload.imageData);
        
        self.postMessage({
          type: 'success',
          payload: { saliencyMap },
        } as WorkerResponse);
        break;
      }
      
      case 'autoCrop': {
        const saliencyMap = computeSaliency(payload.imageData);
        const cropRegion = findOptimalCrop(
          saliencyMap,
          payload.targetWidth || 400,
          payload.targetHeight || 300
        );
        
        self.postMessage({
          type: 'success',
          payload: { saliencyMap, cropRegion },
        } as WorkerResponse);
        break;
      }
      
      case 'extractColors': {
        const dominantColors = extractDominantColors(payload.imageData);
        
        self.postMessage({
          type: 'success',
          payload: { dominantColors },
        } as WorkerResponse);
        break;
      }
      
      case 'processImage': {
        const saliencyMap = computeSaliency(payload.imageData);
        const cropRegion = findOptimalCrop(
          saliencyMap,
          payload.targetWidth || 400,
          payload.targetHeight || 300
        );
        const dominantColors = extractDominantColors(payload.imageData);
        
        self.postMessage({
          type: 'success',
          payload: { saliencyMap, cropRegion, dominantColors },
        } as WorkerResponse);
        break;
      }
      
      default:
        self.postMessage({
          type: 'error',
          error: `Unknown message type: ${type}`,
        } as WorkerResponse);
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    } as WorkerResponse);
  }
};

self.addEventListener('message', (event: MessageEvent<WorkerMessage>) => {
  handleMessage(event.data);
});
