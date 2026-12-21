/**
 * 把照片縮到最長邊 maxSize 像素並轉成 JPEG。
 * 手機原圖常常 3–6 MB，直接存成 base64 會塞爆瀏覽器的儲存空間（約 5 MB），
 * 也會讓 PDF 變得很慢很大。壓縮後每張約 200–400 KB。
 */
export const compressImage = (file: File, maxSize = 1600, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      const longest = Math.max(image.naturalWidth, image.naturalHeight) || 1;
      const ratio = Math.min(1, maxSize / longest);
      const width = Math.max(1, Math.round(image.naturalWidth * ratio));
      const height = Math.max(1, Math.round(image.naturalHeight * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Canvas is not available'));
        return;
      }
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Cannot read image: ${file.name}`));
    };

    image.src = url;
  });
