// my-app/app/components/FileList.tsx
'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/app/lib/supabase';

// 定义文件类型接口
interface StoredFile {
  name: string;
  path: string;
  size: number;
  created_at: string;
}

export default function FileList() {
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 加载存储桶中的文件
  const fetchFiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.storage.from('documents').list('', {
        sortBy: { column: 'created_at', order: 'desc' },
      });

      if (error) throw new Error(error.message);
      const transformedFiles: StoredFile[] = data.map((file: any) => ({
        name: file.name,
        path: file.name,
        size: file.metadata?.size || 0,
        created_at: file.created_at,
      }));
      setFiles(transformedFiles);
    } catch (err) {
      setError(`Failed to load files: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 删除文件
  const handleDelete = async (filePath: string) => {
    if (confirm('Are you sure you want to delete this file?')) {
      try {
        const { error } = await supabase.storage.from('documents').remove([filePath]);
        if (error) throw new Error(error.message);
        // 刷新列表
        fetchFiles();
      } catch (err) {
        setError(`Delete failed: ${(err as Error).message}`);
      }
    }
  };

  // 页面加载时获取文件列表
  useEffect(() => {
    fetchFiles();
  }, []);

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className="border rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4">Stored Documents</h3>
      {loading ? (
        <p className="text-gray-500">Loading files...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : files.length === 0 ? (
        <p className="text-gray-500">No documents uploaded yet</p>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2">File Name</th>
              <th className="text-left py-2">Size</th>
              <th className="text-left py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.path} className="border-b">
                <td className="py-2">{file.name}</td>
                <td className="py-2">{formatFileSize(file.size)}</td>
                <td className="py-2 flex gap-2">
                  <a
                    href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${file.path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View
                  </a>
                  <button
                    onClick={() => handleDelete(file.path)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}