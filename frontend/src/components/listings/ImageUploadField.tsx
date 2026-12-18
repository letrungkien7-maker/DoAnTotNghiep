import React, { useRef, useState } from 'react';
import { UploadCloud, Trash2, CheckCircle2, Loader2, Plus, Link as LinkIcon } from 'lucide-react';
import { ListingImage } from '@/types';
import { listingService } from '@/services/listing.service';

interface ImageUploadFieldProps {
  images: ListingImage[];
  onChange: (images: ListingImage[]) => void;
  maxImages?: number;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  images,
  onChange,
  maxImages = 10,
}) => {
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [urlInput, setUrlInput] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxImages) {
      setUploadError(`Tối đa chỉ được tải lên ${maxImages} hình ảnh cho mỗi tin đăng.`);
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      const newUploadedList: ListingImage[] = [...images];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`Tệp "${file.name}" vượt quá dung lượng tối đa cho phép 10MB.`);
        }

        const uploaded = await listingService.uploadImage(file);
        newUploadedList.push({
          image_url: uploaded.image_url,
          public_id: uploaded.public_id,
          is_thumbnail: newUploadedList.length === 0,
          display_order: newUploadedList.length,
        });
      }

      onChange(newUploadedList);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tải ảnh lên thất bại. Vui lòng thử lại.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrlImage = () => {
    if (!urlInput.trim()) return;
    if (images.length >= maxImages) {
      setUploadError(`Tối đa chỉ được tải lên ${maxImages} hình ảnh.`);
      return;
    }

    const newImg: ListingImage = {
      image_url: urlInput.trim(),
      public_id: `url_${Date.now()}`,
      is_thumbnail: images.length === 0,
      display_order: images.length,
    };
    onChange([...images, newImg]);
    setUrlInput('');
    setUploadError(null);
  };

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    if (updated.length > 0 && !updated.some((img) => img.is_thumbnail)) {
      updated[0].is_thumbnail = true;
    }
    onChange(updated);
  };

  const handleSetThumbnail = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      is_thumbnail: i === index,
    }));
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`p-6 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all ${
          isUploading
            ? 'bg-blue-50/50 border-blue-400 pointer-events-none'
            : 'bg-gray-50/80 hover:bg-blue-50/40 border-gray-300 hover:border-blue-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
          disabled={isUploading}
        />

        <div className="flex flex-col items-center justify-center space-y-2">
          {isUploading ? (
            <>
              <Loader2 className="w-9 h-9 text-blue-600 animate-spin" />
              <p className="text-sm font-semibold text-blue-700">Đang tải ảnh lên hệ thống...</p>
              <p className="text-xs text-gray-400">Vui lòng chờ trong giây lát</p>
            </>
          ) : (
            <>
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-1">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-gray-700">
                Bấm vào đây để chọn ảnh từ thiết bị của bạn
              </p>
              <p className="text-xs text-gray-500">
                Hỗ trợ định dạng JPG, PNG, WEBP (Tối đa 10MB/ảnh, tối thiểu 3 ảnh để duyệt)
              </p>
            </>
          )}
        </div>
      </div>

      {/* Upload Error Banner */}
      {uploadError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center justify-between">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-red-500 hover:text-red-800 font-bold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Alternative URL paste toggle */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>Đã chọn: <strong className="text-gray-900">{images.length}/{maxImages}</strong> ảnh</span>
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 font-medium"
        >
          <LinkIcon className="w-3.5 h-3.5" />
          <span>{showUrlInput ? 'Ẩn nhập link ảnh ngoài' : 'Hoặc dán link ảnh từ URL trực tuyến'}</span>
        </button>
      </div>

      {showUrlInput && (
        <div className="flex gap-2 p-3 bg-gray-50 border border-gray-200 rounded-xl">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Dán liên kết ảnh ngoài (https://...)..."
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={handleAddUrlImage}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm</span>
          </button>
        </div>
      )}

      {/* Uploaded Gallery Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-2">
          {images.map((img, idx) => (
            <div
              key={idx}
              className={`relative rounded-xl overflow-hidden border-2 aspect-[4/3] group shadow-sm ${
                img.is_thumbnail ? 'border-blue-600 ring-2 ring-blue-200' : 'border-gray-200'
              }`}
            >
              <img
                src={img.image_url}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400';
                }}
              />

              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-1 p-2">
                {!img.is_thumbnail && (
                  <button
                    type="button"
                    onClick={() => handleSetThumbnail(idx)}
                    className="px-2 py-1 bg-blue-600 text-white rounded text-[10px] font-bold hover:bg-blue-700"
                    title="Đặt làm ảnh đại diện"
                  >
                    Làm đại diện
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700"
                  title="Xóa ảnh"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {img.is_thumbnail && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-blue-600 text-white text-[9px] font-bold rounded flex items-center space-x-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  <span>Ảnh đại diện</span>
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
