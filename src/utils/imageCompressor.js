/**
 * Redimensiona y comprime una imagen local en el navegador usando Canvas
 * (máximo 200x200px, formato WebP con fallback a JPEG, calidad 0.7)
 * para guardarla como string Base64 liviano dentro de Firestore (`logoDataUrl`),
 * evitando la necesidad de Firebase Storage.
 */

const MAX_DIMENSION = 200;
const QUALITY = 0.7;

export function compressImageToBase64(file, { maxSize = MAX_DIMENSION, quality = QUALITY } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Seleccioná un archivo de imagen válido (JPG, PNG o WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));

      img.onload = () => {
        try {
          let { width, height } = img;

          if (width > maxSize || height > maxSize) {
            if (width >= height) {
              height = Math.max(1, Math.round((height * maxSize) / width));
              width = maxSize;
            } else {
              width = Math.max(1, Math.round((width * maxSize) / height));
              height = maxSize;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Tu navegador no soporta compresión de imágenes con Canvas.'));
            return;
          }

          // Fondo blanco limpio para transparencias si cae a JPEG
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // Intentar WebP primero; si el navegador no soporta WebP, usar JPEG
          let dataUrl = canvas.toDataURL('image/webp', quality);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          resolve({
            dataUrl,
            width,
            height,
            approxKB: Math.round((dataUrl.length * 3) / 4 / 1024),
          });
        } catch {
          reject(new Error('Ocurrió un error al comprimir la imagen.'));
        }
      };

      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
}
