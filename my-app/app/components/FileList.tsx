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
      const { data, error } = await supabase.storage.from('Task 2').list('', {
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
      setError(''); // 清除之前的错误
      try {
        const { error } = await supabase.storage.from('Task 2').remove([filePath]);
        if (error) {
          console.error('Delete error:', error);
          throw new Error(error.message);
        }
        // 删除成功，刷新列表
        alert('File deleted successfully!');
        await fetchFiles();
      } catch (err) {
        const errorMsg = `Delete failed: ${(err as Error).message}`;
        console.error(errorMsg, err);
        setError(errorMsg);
        alert(errorMsg);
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
    <div className="w-full">
      <h3 className="text-xl font-semibold mb-4 text-yellow-400">Stored Documents</h3>
      {loading ? (
        <p className="text-yellow-300">Loading files...</p>
      ) : error ? (
        <p className="text-red-400">{error}</p>
      ) : files.length === 0 ? (
        <p className="text-yellow-300">No documents uploaded yet</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-full table-auto">
            <thead>
              <tr className="border-b border-yellow-600">
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold">File Name</th>
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold hidden sm:table-cell">Size</th>
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => (
                <tr key={file.path} className="border-b border-yellow-800 hover:bg-gray-800 transition-colors">
                  <td className="py-3 px-2 text-yellow-300 break-all">{file.name}</td>
                  <td className="py-3 px-2 text-yellow-300 hidden sm:table-cell">{formatFileSize(file.size)}</td>
                  <td className="py-3 px-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <a
                        href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/Task 2/${file.path}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-yellow-400 hover:text-yellow-300 underline text-sm"
                      >
                        View
                      </a>
                      <button
                        onClick={() => handleDelete(file.path)}
                        className="text-red-400 hover:text-red-300 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}