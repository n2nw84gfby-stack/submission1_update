'use client';
import { useState } from "react";
// 新增：导入上传组件和文件列表组件（后续创建）
import FileUploader from '@/app/components/FileUploader';
import FileList from '@/app/components/FileList';

export default function Home() {
  const [status, setStatus] = useState("Frontend running");

  async function checkBackend() {
    setStatus("Checking backend...");
    const res = await fetch('/api/health');
    const data = await res.json();
    setStatus(`Backend says: ${data.message}`);
  }

  // 新增：文件上传成功后的回调（仅提示，不影响原有功能）
  const handleUploadSuccess = (data: any) => {
    alert(`Uploaded successfully! File: ${data.fileName}`);
    // 刷新页面以更新文件列表（可选，不影响健康检查）
    window.location.reload();
  };

  return (
    <div style={{ fontFamily: "system-ui", padding: 24, maxWidth: 800 }}>
      {}
      <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem', color: '#1d324b' }}>AI Summary App</h1>
      <button 
        onClick={checkBackend}
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded"
      >
        Check backend
      </button>
      <p style={{ marginTop: 12 }}>{status}</p>

      {/* 新增：Section 6 功能，用分隔线区分，不影响原有 UI */}
      <hr style={{ margin: '2rem 0', border: '1px solid #eee' }} />
      
      {/* 新增：文件上传组件 */}
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#1d324b' }}>Document Upload</h2>
        <FileUploader onUploadSuccess={handleUploadSuccess} />
      </div>

      {/* 新增：文件列表组件 */}
      <div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#1d324b' }}>Stored Documents</h2>
        <FileList />
      </div>
    </div>
  );
}