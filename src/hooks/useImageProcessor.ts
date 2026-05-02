import { useState, useRef, useEffect } from 'react';
import { ImageProcessingResult } from '../types';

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

export const useImageProcessor = () => {
  const workerRef = useRef<Worker | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof Worker !== 'undefined') {
      workerRef.current = new Worker(
        new URL('../workers/imageProcessor.worker.ts', import.meta.url),
        { type: 'module' }
      );
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const processImage = (
    type: WorkerMessage['type'],
    imageData: ImageData,
    targetWidth?: number,
    targetHeight?: number
  ): Promise<ImageProcessingResult> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        const errorMsg = 'Web Worker is not available';
        setError(errorMsg);
        reject(new Error(errorMsg));
        return;
      }

      setIsProcessing(true);
      setProgress(0);
      setError(null);

      const message: WorkerMessage = {
        type,
        payload: {
          imageData,
          targetWidth,
          targetHeight,
        },
      };

      const handleMessage = (event: MessageEvent<WorkerResponse>) => {
        const response = event.data;

        if (response.type === 'progress') {
          setProgress(response.progress || 0);
        } else if (response.type === 'success') {
          setIsProcessing(false);
          setProgress(100);
          
          const result: ImageProcessingResult = {
            success: true,
            saliencyMap: response.payload?.saliencyMap,
            cropRegion: response.payload?.cropRegion,
            dominantColors: response.payload?.dominantColors,
          };
          
          workerRef.current?.removeEventListener('message', handleMessage);
          workerRef.current?.removeEventListener('error', handleError);
          resolve(result);
        } else if (response.type === 'error') {
          setIsProcessing(false);
          setError(response.error || 'Unknown error');
          
          workerRef.current?.removeEventListener('message', handleMessage);
          workerRef.current?.removeEventListener('error', handleError);
          reject(new Error(response.error));
        }
      };

      const handleError = (errorEvent: ErrorEvent) => {
        setIsProcessing(false);
        const errorMsg = errorEvent.message || 'Worker error';
        setError(errorMsg);
        
        workerRef.current?.removeEventListener('message', handleMessage);
        workerRef.current?.removeEventListener('error', handleError);
        reject(new Error(errorMsg));
      };

      workerRef.current.addEventListener('message', handleMessage);
      workerRef.current.addEventListener('error', handleError);
      workerRef.current.postMessage(message);
    });
  };

  const detectSaliency = (imageData: ImageData): Promise<ImageProcessingResult> => {
    return processImage('detectSaliency', imageData);
  };

  const autoCrop = (
    imageData: ImageData,
    targetWidth: number = 400,
    targetHeight: number = 300
  ): Promise<ImageProcessingResult> => {
    return processImage('autoCrop', imageData, targetWidth, targetHeight);
  };

  const extractColors = (imageData: ImageData): Promise<ImageProcessingResult> => {
    return processImage('extractColors', imageData);
  };

  const processImageFull = (
    imageData: ImageData,
    targetWidth: number = 400,
    targetHeight: number = 300
  ): Promise<ImageProcessingResult> => {
    return processImage('processImage', imageData, targetWidth, targetHeight);
  };

  return {
    isProcessing,
    progress,
    error,
    detectSaliency,
    autoCrop,
    extractColors,
    processImageFull,
  };
};
