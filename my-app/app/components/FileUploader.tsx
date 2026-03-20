// my-app/app/components/FileUploader.tsx
'use client';
import { useState } from 'react';

interface FileUploaderProps {
  onUploadSuccess: (data: { fileName: string; [key: string]: unknown }) => void;
}

export default function FileUploader({ onUploadSuccess }: FileUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        onUploadSuccess(data.data);
        // 重置表单
        (e.target as HTMLFormElement).reset();
        setFile(null);
      } else {
        setError(`Upload failed: ${data.error}`);
      }
    } catch (err) {
      setError(`Upload error: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={handleFileChange}
          className="flex-1 px-4 py-2 bg-gray-800 border border-yellow-600 rounded-lg text-yellow-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-yellow-500 file:text-black file:font-semibold hover:file:bg-yellow-600 file:cursor-pointer transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !file}
          className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-6 py-2 rounded-lg disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap"
        >
          {loading ? 'Uploading...' : 'Upload Document'}
        </button>
      </div>
      {file && !loading && (
        <p className="text-yellow-300 mt-3 text-sm">✓ {file.name} selected - Ready to upload</p>
      )}
      {error && <p className="text-red-400 mt-3 text-sm">{error}</p>}
    </form>
  );
}