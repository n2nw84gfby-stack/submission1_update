// my-app/app/components/FileList.tsx
'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/app/lib/supabase';
import DocumentViewer from './DocumentViewer';

interface StoredFile {
  name: string;
  path: string;
  size: number;
  created_at: string;
}

// 新增：数据库文档接口
interface Document {
  id: string;
  file_name: string;
  storage_path: string;
  public_url: string;
  file_size: number;
  file_type: string;
  created_at: string;
}

// 新增：数据库摘要接口
interface Summary {
  id: string;
  document_id: string;
  summary_text: string;
  created_at: string;
  updated_at: string;
}

// 新增：选中文档接口
interface SelectedDocument {
  id?: string;
  url: string;
  name: string;
}

export default function FileList() {
  const [files, setFiles] = useState<StoredFile[]>([]);
  // 新增：数据库文档列表状态
  const [documents, setDocuments] = useState<Document[]>([]);
  // 新增：数据库摘要列表状态
  const [summaries, setSummaries] = useState<Summary[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // 新增：生成摘要加载状态
  const [generatingSummaryId, setGeneratingSummaryId] = useState<string | null>(null);
  // 新增：摘要弹窗状态
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  
  // 新增：文档查看器状态
  const [selectedDocument, setSelectedDocument] = useState<SelectedDocument | null>(null);

  // 重构：加载数据（优先从数据库读取，兼容原有存储桶逻辑）
  const fetchData = async () => {
    setLoading(true);
    setError(''); // 清除之前的错误
    try {
      // 第一步：尝试从数据库读取（新逻辑）
      const { data: docs, error: docsError } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      const { data: sums, error: sumsError } = await supabase
        .from('summaries')
        .select('*');

      if (!docsError && docs && docs.length > 0) {
        // 数据库有数据，优先使用
        setDocuments(docs);
        setSummaries(sums || []);
        setFiles([]); // 清空文件列表
      } else {
        // 兼容：数据库没有数据或表不存在时，从存储桶读取（保留原有逻辑）
        const { data, error } = await supabase.storage.from('Task 2').list('', {
          sortBy: { column: 'created_at', order: 'desc' },
        });

        if (error) throw new Error(error.message);
        const transformedFiles: StoredFile[] = data.map((file: { name: string; metadata?: { size?: number }; created_at: string }) => ({
          name: file.name,
          path: file.name,
          size: file.metadata?.size || 0,
          created_at: file.created_at,
        }));
        setFiles(transformedFiles);
        setDocuments([]); // 清空文档列表
        setSummaries([]); // 清空摘要列表
        if (docsError) {
          console.warn('Database table not available, using storage files only:', docsError.message);
        }
      }

      if (sumsError) console.warn('Summary fetch error:', sumsError.message);
    } catch (err) {
      const errorMsg = `Failed to load files: ${(err as Error).message}`;
      console.error(errorMsg, err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };
  // 删除文件：调用服务端 API，成功后直接更新本地状态
  const handleDelete = async (filePath: string, docId?: string) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    setError('');

    try {
      const res = await fetch('/api/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId, storagePath: filePath }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Delete failed');
      }

      // 服务端删除成功 → 直接更新本地状态（不调用 fetchData，避免脏数据回来）
      if (docId) {
        setDocuments(prev => prev.filter(d => d.id !== docId));
        setSummaries(prev => prev.filter(s => s.document_id !== docId));
      } else {
        setFiles(prev => prev.filter(f => f.path !== filePath));
      }

      // 关闭正在查看的文档
      if (selectedDocument?.id === docId) {
        setSelectedDocument(null);
      }
    } catch (err) {
      const msg = (err as Error).message;
      console.error('Delete error:', msg);
      setError(msg);
    }
  };

  // 新增：生成摘要功能
  const handleGenerateSummary = async (docId: string) => {
    setGeneratingSummaryId(docId);
    setError('');
    try {
      const res = await fetch(`/api/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId }),
      });

      // 检查响应类型
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Summary API not available or returned invalid response');
      }

      const data = await res.json();
      if (res.ok) {
        alert('Summary generated successfully!');
        await fetchData(); // 刷新数据
      } else {
        const errorMsg = `Summary failed: ${data.error || 'Unknown error'}`;
        setError(errorMsg);
        alert(errorMsg);
      }
    } catch (err) {
      const errorMsg = `Summary error: ${(err as Error).message}`;
      console.error(errorMsg, err);
      setError(errorMsg);
      alert(errorMsg);
    } finally {
      setGeneratingSummaryId(null);
    }
  };

  // 新增：打开摘要弹窗
  const openSummaryModal = (summary: string, fileName: string) => {
    setSelectedSummary(summary);
    setSelectedFileName(fileName);
    setModalOpen(true);
  };

  // 新增：关闭摘要弹窗
  const closeSummaryModal = () => {
    setModalOpen(false);
    setSelectedSummary('');
    setSelectedFileName('');
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  // 新增：获取文档对应的摘要
  const getSummary = (docId: string) => {
    return summaries.find((sum) => sum.document_id === docId);
  };

  return (
    <div className="w-full">
      <h3 className="text-xl font-semibold mb-4 text-yellow-400">Stored Documents</h3>
      {loading ? (
        <p className="text-yellow-300">Loading files...</p>
      ) : error ? (
        <p className="text-red-400">{error}</p>
      ) : (documents.length > 0 ? (
        // 新逻辑：显示数据库中的文档（带摘要功能）
        <div className="overflow-x-auto">
          <table className="w-full min-w-full table-auto">
            <thead>
              <tr className="border-b border-yellow-600">
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold">File Name</th>
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold hidden sm:table-cell">Size</th>
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold hidden md:table-cell">Summary</th>
                <th className="text-left py-3 px-2 text-yellow-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => {
                const summary = getSummary(doc.id);
                return (
                  <tr key={doc.id} className="border-b border-yellow-800 hover:bg-gray-800 transition-colors">
                    <td className="py-3 px-2 text-yellow-300 break-all">{doc.file_name}</td>
                    <td className="py-3 px-2 text-yellow-300 hidden sm:table-cell">{formatFileSize(doc.file_size)}</td>
                    <td className="py-3 px-2 hidden md:table-cell">
                      {summary ? (
                        <button
                          onClick={() => openSummaryModal(summary.summary_text, doc.file_name)}
                          className="text-yellow-400 hover:text-yellow-300 underline text-sm"
                        >
                          View Summary
                        </button>
                      ) : (
                        <span className="text-yellow-300/70 text-sm">No summary</span>
                      )}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          onClick={() => setSelectedDocument({ id: doc.id, url: doc.public_url, name: doc.file_name })}
                          className="text-yellow-400 hover:text-yellow-300 underline text-sm"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleGenerateSummary(doc.id)}
                          disabled={generatingSummaryId === doc.id || !!summary}
                          className="text-purple-400 hover:text-purple-300 text-sm font-medium disabled:text-gray-500"
                        >
                          {generatingSummaryId === doc.id ? 'Generating...' : 'Generate Summary'}
                        </button>
                        <button
                          onClick={() => handleDelete(doc.storage_path, doc.id)}
                          className="text-red-400 hover:text-red-300 text-sm font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : files.length === 0 ? (
        <p className="text-yellow-300">No documents uploaded yet</p>
      ) : (
        // 兼容：显示存储桶中的文件（原有逻辑）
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
                      <button
                        onClick={() => setSelectedDocument({ 
                          url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/Task 2/${file.path}`,
                          name: file.name 
                        })}
                        className="text-yellow-400 hover:text-yellow-300 underline text-sm"
                      >
                        View
                      </button>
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
      ))}

      {/* 新增：摘要弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-lg max-w-4xl w-full max-h-[80vh] overflow-auto border border-yellow-600">
            <div className="p-4 border-b border-yellow-700 flex justify-between items-center">
              <h4 className="text-lg font-semibold text-yellow-400">Summary: {selectedFileName}</h4>
              <button
                onClick={closeSummaryModal}
                className="text-yellow-400 hover:text-yellow-300 text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6 text-yellow-300 whitespace-pre-line">
              {selectedSummary}
            </div>
          </div>
        </div>
      )}

      {/* 新增：文档查看器侧边栏 */}
      {selectedDocument && (
        <DocumentViewer
          documentId={selectedDocument.id}
          documentUrl={selectedDocument.url}
          fileName={selectedDocument.name}
          onClose={() => setSelectedDocument(null)}
        />
      )}
    </div>
  );
}