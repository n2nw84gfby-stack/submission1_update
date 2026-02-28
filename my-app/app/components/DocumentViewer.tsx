// my-app/app/components/DocumentViewer.tsx
'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/app/lib/supabase';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface DocumentViewerProps {
  documentId?: string;
  documentUrl: string;
  fileName: string;
  onClose: () => void;
}

export default function DocumentViewer({ documentId, documentUrl, fileName, onClose }: DocumentViewerProps) {
  const [activeTab, setActiveTab] = useState<'viewer' | 'text' | 'summary'>('viewer');
  const [extractedText, setExtractedText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 加载已有的摘要
  useEffect(() => {
    const loadExistingSummary = async () => {
      if (!documentId) return;
      
      try {
        const { data, error } = await supabase
          .from('summaries')
          .select('summary_text')
          .eq('document_id', documentId)
          .single();
        
        if (!error && data) {
          setSummary(data.summary_text);
        }
      } catch (err) {
        console.log('No existing summary found');
      }
    };
    
    loadExistingSummary();
  }, [documentId]);

  // 提取文本功能
  const handleExtractText = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(documentId ? { documentId } : { documentUrl, fileName }),
      });

      if (!res.ok) throw new Error('Failed to extract text');
      const data = await res.json();
      setExtractedText(data.data?.text || data.text || 'No text extracted');
      setActiveTab('text');
    } catch (err) {
      setError(`Extract failed: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 生成摘要功能
  const handleGenerateSummary = async () => {
    if (!documentId) {
      setError('Document ID is required for summary generation');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to generate summary');
      }
      
      const responseData = await res.json();
      
      // 优先使用 API 直接返回的摘要
      if (responseData.summary) {
        setSummary(responseData.summary);
        setActiveTab('summary');
      } else {
        // 如果 API 没有返回摘要，等待后从数据库获取
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const { data, error: dbError } = await supabase
          .from('summaries')
          .select('summary_text')
          .eq('document_id', documentId)
          .single();
        
        if (!dbError && data && data.summary_text) {
          setSummary(data.summary_text);
          setActiveTab('summary');
        } else {
          console.error('Database query error:', dbError);
          setError('Summary generated but failed to retrieve. Please try refreshing the page.');
        }
      }
    } catch (err) {
      setError(`Summary failed: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-screen w-full lg:w-[600px] bg-gray-900 border-l border-yellow-600 flex flex-col z-40">
      {/* 头部 */}
      <div className="flex items-center justify-between p-4 border-b border-yellow-700">
        <h3 className="text-lg font-semibold text-yellow-400 truncate flex-1">
          Document: {fileName}
        </h3>
        <button
          onClick={onClose}
          className="ml-4 text-yellow-400 hover:text-yellow-300 text-2xl font-bold"
        >
          ×
        </button>
      </div>

      {/* 标签页 */}
      <div className="flex border-b border-yellow-700">
        <button
          onClick={() => setActiveTab('viewer')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'viewer'
              ? 'bg-yellow-600 text-black'
              : 'text-yellow-400 hover:bg-gray-800'
          }`}
        >
          PDF Viewer
        </button>
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'text'
              ? 'bg-yellow-600 text-black'
              : 'text-yellow-400 hover:bg-gray-800'
          }`}
        >
          Extracted Text
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'summary'
              ? 'bg-yellow-600 text-black'
              : 'text-yellow-400 hover:bg-gray-800'
          }`}
        >
          Summary
        </button>
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-2 p-4 bg-gray-800 border-b border-yellow-700">
        <button
          onClick={handleExtractText}
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded disabled:bg-gray-600 transition-colors text-sm font-medium"
        >
          {loading && activeTab === 'text' ? 'Extracting...' : '📄 Extract'}
        </button>
        <button
          onClick={handleGenerateSummary}
          disabled={loading || !documentId}
          className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded disabled:bg-gray-600 transition-colors text-sm font-medium"
          title={!documentId ? 'Document must be uploaded to database for summary generation' : ''}
        >
          {loading && activeTab === 'summary' ? 'Generating...' : '✨ Generate Summary'}
        </button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-auto p-4">
        {error && (
          <div className="bg-red-900/50 border border-red-600 text-red-300 p-3 rounded mb-4">
            {error}
          </div>
        )}

        {activeTab === 'viewer' && (
          <div className="h-full">
            {fileName.toLowerCase().endsWith('.pdf') ? (
              <iframe
                src={documentUrl}
                className="w-full h-full border border-yellow-600 rounded"
                title={fileName}
              />
            ) : (
              <div className="bg-gray-800 p-6 rounded border border-yellow-600 text-yellow-300">
                <p className="mb-4">Preview not available for this file type.</p>
                <a
                  href={documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-yellow-400 hover:text-yellow-300 underline"
                >
                  Open in new tab →
                </a>
              </div>
            )}
          </div>
        )}

        {activeTab === 'text' && (
          <div className="bg-gray-800 p-4 rounded border border-yellow-600">
            {extractedText ? (
              <>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-yellow-400 font-semibold">Extracted Text:</h4>
                  <button
                    onClick={() => navigator.clipboard.writeText(extractedText)}
                    className="text-sm bg-yellow-600 hover:bg-yellow-700 text-black px-3 py-1 rounded"
                  >
                    Copy
                  </button>
                </div>
                <div className="w-full h-[500px] bg-black text-yellow-300 p-4 rounded border border-yellow-700 overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">{extractedText}</pre>
                </div>
              </>
            ) : (
              <p className="text-yellow-300/70">Click "Extract" button to extract text from the document.</p>
            )}
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="bg-gray-800 p-4 rounded border border-yellow-600">
            {summary ? (
              <>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-yellow-400 font-semibold">AI Summary:</h4>
                  <button
                    onClick={() => navigator.clipboard.writeText(summary)}
                    className="text-sm bg-yellow-600 hover:bg-yellow-700 text-black px-3 py-1 rounded"
                  >
                    Copy
                  </button>
                </div>
                <div className="w-full h-[500px] bg-black text-yellow-300 p-4 rounded border border-yellow-700 overflow-y-auto prose prose-invert prose-yellow max-w-none text-sm leading-relaxed">
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({node, ...props}) => <h1 className="text-yellow-400 text-xl font-bold mb-3 mt-4" {...props} />,
                      h2: ({node, ...props}) => <h2 className="text-yellow-400 text-lg font-bold mb-2 mt-3" {...props} />,
                      h3: ({node, ...props}) => <h3 className="text-yellow-400 text-base font-bold mb-2 mt-2" {...props} />,
                      p: ({node, ...props}) => <p className="mb-3 text-yellow-300" {...props} />,
                      ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-3 text-yellow-300" {...props} />,
                      ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-3 text-yellow-300" {...props} />,
                      li: ({node, ...props}) => <li className="mb-1" {...props} />,
                      strong: ({node, ...props}) => <strong className="font-bold text-yellow-200" {...props} />,
                      code: ({node, ...props}) => <code className="bg-gray-700 px-1 py-0.5 rounded text-yellow-400" {...props} />,
                    }}
                  >
                    {summary}
                  </ReactMarkdown>
                </div>
              </>
            ) : (
              <p className="text-yellow-300/70">Click "Regenerate Summary" button to generate an AI summary.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
