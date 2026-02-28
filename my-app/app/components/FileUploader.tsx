// my-app/app/components/FileUploader.tsx
'use client';
import { useState } from 'react';

interface FileUploaderProps {
  onUploadSuccess: (data: any) => void;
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
    <form onSubmit={handleSubmit} className="mb-8">
      <div className="flex items-center gap-4">
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={handleFileChange}
          className="px-4 py-2 border rounded"
        />
        <button
          type="submit"
          disabled={loading || !file}
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Uploading...' : 'Upload Document'}
        </button>
      </div>
      {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
    </form>
  );
}