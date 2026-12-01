import React, { useState, useRef } from 'react';
import { ProjectItem } from '../types';

interface AddImageModalProps {
  isOpen: boolean;
  isUnlocked: boolean;
  onUnlock: () => void;
  onClose: () => void;
  onAddProject: (project: ProjectItem) => void;
}

const GALLERY_ACCESS_PASSWORD = 'Quickarc';

const CATEGORY_SUGGESTIONS = [
  'Gates & Fencing',
  'Balustrades & Railings',
  'Mobile Trailer Repair',
  'Security & Grills',
  'Pet & Ute Cages',
  'Custom Fabrication',
];

const compressImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDimension = 1280;
        let { width, height } = img;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not load the selected image file.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
};

export const AddImageModal: React.FC<AddImageModalProps> = ({
  isOpen,
  isUnlocked,
  onUnlock,
  onClose,
  onAddProject,
}) => {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [imageSrc, setImageSrc] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Custom Fabrication');
  const [description, setDescription] = useState('');
  const [beforeAfter, setBeforeAfter] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setPasswordInput('');
    setShowPassword(false);
    setPasswordError('');
    setUploadMode('file');
    setImageSrc('');
    setImageUrlInput('');
    setTitle('');
    setCategory('Custom Fabrication');
    setDescription('');
    setBeforeAfter(false);
    setError('');
    setIsProcessing(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === GALLERY_ACCESS_PASSWORD) {
      setPasswordError('');
      setPasswordInput('');
      onUnlock();
    } else {
      setPasswordError('Incorrect password. Please try again.');
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, etc.).');
      return;
    }

    setError('');
    setIsProcessing(true);
    try {
      const compressedDataUrl = await compressImageFile(file);
      setImageSrc(compressedDataUrl);
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process this image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleUrlChange = (value: string) => {
    setImageUrlInput(value);
    setImageSrc(value.trim());
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalImage = uploadMode === 'url' ? imageUrlInput.trim() : imageSrc;

    if (!finalImage) {
      setError('Please upload an image or enter a valid image URL.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a project title.');
      return;
    }

    const newProject: ProjectItem = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      category: category.trim() || 'Custom Fabrication',
      description:
        description.trim() ||
        'Custom mobile welding and fabrication project completed by Quick Arc.',
      image: finalImage,
      beforeAfter,
      isCustom: true,
    };

    onAddProject(newProject);
    resetForm();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl relative border border-white/20 my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#e9e8e7] flex items-center justify-between bg-[#fbf9f9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d1e4ff] text-[#085f9e] flex items-center justify-center">
              <span className="material-symbols-outlined">
                {isUnlocked ? 'add_photo_alternate' : 'lock'}
              </span>
            </div>
            <div>
              <h3 className="font-['Hanken_Grotesk'] text-xl font-bold text-[#1b1c1c]">
                {isUnlocked ? 'Add Gallery Image' : 'Password Required'}
              </h3>
              <p className="text-xs text-[#414750] font-['Work_Sans']">
                {isUnlocked
                  ? 'Showcase a new welding or fabrication project'
                  : 'Enter the password to add photos to the gallery'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-[#e9e8e7] text-[#1b1c1c] flex items-center justify-center hover:bg-[#d6d4d2] transition-colors"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {!isUnlocked ? (
          <form onSubmit={handlePasswordSubmit} className="p-6 space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#414750] mb-1.5">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Enter password"
                  autoFocus
                  className="w-full px-4 py-2.5 pr-11 rounded-lg border border-[#c1c7d2] text-sm font-['Work_Sans'] text-[#1b1c1c] focus:outline-none focus:border-[#085f9e]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#717781] hover:text-[#1b1c1c] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {passwordError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{passwordError}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#e9e8e7]">
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-lg border border-[#c1c7d2] text-[#414750] hover:bg-[#efeded] font-['Work_Sans'] font-semibold text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#085f9e] hover:bg-[#064a7c] text-white font-['Work_Sans'] font-semibold text-sm btn-shadow transition-all flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">lock_open</span>
                <span>Unlock</span>
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Source Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#efeded] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setUploadMode('file');
                setError('');
              }}
              className={`py-2 px-3 rounded-md text-xs font-['Work_Sans'] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                uploadMode === 'file'
                  ? 'bg-white text-[#085f9e] shadow-sm'
                  : 'text-[#414750] hover:text-[#1b1c1c]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              <span>Upload Photo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadMode('url');
                setError('');
              }}
              className={`py-2 px-3 rounded-md text-xs font-['Work_Sans'] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                uploadMode === 'url'
                  ? 'bg-white text-[#085f9e] shadow-sm'
                  : 'text-[#414750] hover:text-[#1b1c1c]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">link</span>
              <span>Image URL</span>
            </button>
          </div>

          {/* Image Input */}
          {uploadMode === 'file' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                }}
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#085f9e] bg-[#d1e4ff]/30'
                    : 'border-[#c1c7d2] hover:border-[#4183c4] bg-[#fbf9f9]'
                }`}
              >
                {isProcessing ? (
                  <div className="py-6 flex flex-col items-center gap-2 text-[#085f9e]">
                    <span className="material-symbols-outlined text-3xl animate-spin">
                      progress_activity
                    </span>
                    <span className="text-sm font-medium">Processing image...</span>
                  </div>
                ) : imageSrc && uploadMode === 'file' ? (
                  <div className="space-y-3">
                    <div className="h-44 rounded-lg overflow-hidden bg-black/5">
                      <img
                        src={imageSrc}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-xs font-semibold text-[#085f9e]">
                      Click or drag another photo to replace
                    </p>
                  </div>
                ) : (
                  <div className="py-4 space-y-2">
                    <span className="material-symbols-outlined text-4xl text-[#4183c4]">
                      cloud_upload
                    </span>
                    <p className="text-sm font-semibold text-[#1b1c1c]">
                      Click to choose a photo or drag & drop
                    </p>
                    <p className="text-xs text-[#717781]">
                      PNG, JPG, or WebP from your device
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#414750]">
                Image URL *
              </label>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://example.com/welding-project.jpg"
                className="w-full px-4 py-2.5 rounded-lg border border-[#c1c7d2] text-sm font-['Work_Sans'] text-[#1b1c1c] focus:outline-none focus:border-[#085f9e]"
              />
              {imageUrlInput.trim() && (
                <div className="h-40 rounded-lg overflow-hidden bg-[#efeded] border border-[#c1c7d2]">
                  <img
                    src={imageUrlInput.trim()}
                    alt="URL Preview"
                    className="w-full h-full object-contain"
                    onError={() => setError('Unable to load image from this URL.')}
                  />
                </div>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#414750] mb-1.5">
              Project Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="e.g. Custom Aluminium Ute Tray"
              className="w-full px-4 py-2.5 rounded-lg border border-[#c1c7d2] text-sm font-['Work_Sans'] text-[#1b1c1c] focus:outline-none focus:border-[#085f9e]"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#414750] mb-1.5">
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Gates & Fencing"
              className="w-full px-4 py-2.5 rounded-lg border border-[#c1c7d2] text-sm font-['Work_Sans'] text-[#1b1c1c] focus:outline-none focus:border-[#085f9e]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {CATEGORY_SUGGESTIONS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`text-[11px] px-2.5 py-1 rounded font-medium transition-colors ${
                    category === cat
                      ? 'bg-[#085f9e] text-white'
                      : 'bg-[#efeded] text-[#414750] hover:bg-[#d1e4ff] hover:text-[#085f9e]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#414750] mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of the welding or fabrication work..."
              className="w-full px-4 py-2.5 rounded-lg border border-[#c1c7d2] text-sm font-['Work_Sans'] text-[#1b1c1c] focus:outline-none focus:border-[#085f9e] resize-none"
            />
          </div>

          {/* Restoration Badge */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={beforeAfter}
              onChange={(e) => setBeforeAfter(e.target.checked)}
              className="w-4 h-4 accent-[#085f9e] rounded"
            />
            <span className="text-sm text-[#414750] font-['Work_Sans']">
              Mark as On-Site Restoration project
            </span>
          </label>

          {/* Error */}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#e9e8e7]">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-lg border border-[#c1c7d2] text-[#414750] hover:bg-[#efeded] font-['Work_Sans'] font-semibold text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="px-6 py-2.5 rounded-lg bg-[#4183c4] hover:bg-[#3478b8] disabled:opacity-60 text-white font-['Work_Sans'] font-semibold text-sm btn-shadow transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Add to Gallery</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
