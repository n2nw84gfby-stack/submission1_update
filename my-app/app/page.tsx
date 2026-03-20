'use client';
import { useState } from "react";
// 新增：导入上传组件和文件列表组件（后续创建）
import FileUploader from '@/app/components/FileUploader';
import FileList from '@/app/components/FileList';

export default function Home() {
  const [status, setStatus] = useState("Frontend running");
  const [refreshKey, setRefreshKey] = useState(0);

  async function checkBackend() {
    setStatus("Checking backend...");
    const res = await fetch('/api/health');
    const data = await res.json();
    setStatus(`Backend says: ${data.message}`);
  }

  // 文件上传成功后的回调，只刷新文件列表，不刷新整个页面
  const handleUploadSuccess = (data: { fileName: string; [key: string]: unknown }) => {
    setStatus(`Uploaded successfully: ${data.fileName}`);
    // 触发 FileList 刷新，无需重新加载整个页面
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-black text-yellow-400">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12 max-w-7xl">
        {/* 标题区域 */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-yellow-400">
            AI Summary App
          </h1>
          <button 
            onClick={checkBackend}
            className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 px-4 sm:px-6 rounded-lg transition-colors duration-200"
          >
            Check backend
          </button>
          <p className="mt-3 text-yellow-300 text-sm sm:text-base">{status}</p>
        </div>

        {/* 分隔线 */}
        <hr className="border-yellow-600 my-8" />
        
        {/* 文件上传区域 */}
        <div className="mb-8 lg:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 text-yellow-400">
            Document Upload
          </h2>
          <div className="bg-gray-900 p-4 sm:p-6 rounded-lg border border-yellow-600">
            <FileUploader onUploadSuccess={handleUploadSuccess} />
          </div>
        </div>

        {/* 文件列表区域 */}
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 text-yellow-400">
            Stored Documents
          </h2>
          <div className="bg-gray-900 p-4 sm:p-6 rounded-lg border border-yellow-600">
            <FileList key={refreshKey} />
          </div>
        </div>
      </div>
    </div>
  );
}