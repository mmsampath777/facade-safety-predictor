import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image, X, CheckCircle } from 'lucide-react';

export default function ImageDropzone({ onFileSelect, file, preview }) {
    const onDrop = useCallback((acceptedFiles) => {
        if (acceptedFiles.length > 0) {
            onFileSelect(acceptedFiles[0]);
        }
    }, [onFileSelect]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.bmp'] },
        maxFiles: 1,
        maxSize: 10 * 1024 * 1024,
    });

    return (
        <div className="space-y-3">
            {!preview ? (
                <div
                    {...getRootProps()}
                    className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${isDragActive
                            ? 'border-primary-400 bg-primary-500/10 scale-[1.02]'
                            : 'border-white/20 hover:border-primary-500/50 hover:bg-white/5'
                        }`}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-3">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 ${isDragActive ? 'bg-primary-500/30' : 'bg-white/5'
                            }`}>
                            {isDragActive
                                ? <Upload size={28} className="text-primary-400 animate-bounce" />
                                : <Image size={28} className="text-white/40" />
                            }
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white/80">
                                {isDragActive ? 'Drop the image here…' : 'Drag & drop a façade image'}
                            </p>
                            <p className="text-xs text-white/40 mt-1">
                                or <span className="text-primary-400 underline">browse files</span> · JPG, PNG, WebP · max 10 MB
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="relative rounded-2xl overflow-hidden border border-white/10 group">
                    <img
                        src={preview}
                        alt="Uploaded façade"
                        className="w-full h-52 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-dark-950/80 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CheckCircle size={16} className="text-green-400" />
                            <span className="text-xs text-white font-medium truncate max-w-[180px]">
                                {file?.name}
                            </span>
                        </div>
                        <button
                            onClick={(e) => { e.stopPropagation(); onFileSelect(null); }}
                            className="w-7 h-7 rounded-full bg-red-500/80 flex items-center justify-center hover:bg-red-500 transition-colors"
                        >
                            <X size={14} className="text-white" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
