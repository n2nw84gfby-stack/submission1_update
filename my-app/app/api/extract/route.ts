// my-app/app/api/extract/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/app/lib/supabase';
import sanitizeHtml from 'sanitize-html';

export async function POST(request: Request) {
  try {
    const { documentId, documentUrl, fileName } = await request.json();
    
    // 如果有 documentId，从数据库获取
    if (documentId) {
      const { data: doc, error: docError } = await supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .single();

      if (docError) throw new Error(docError.message);

      // 下载文件内容
      const { data: fileData, error: fileError } = await supabase.storage
        .from('Task 2')
        .download(doc.storage_path);

      if (fileError) throw new Error(fileError.message);

      // 提取文本
      let text = '';
      if (doc.file_type === 'application/pdf') {
        try {
          // 使用 pdf-parse v1.x（直接导入函数）
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const pdfParse = require('pdf-parse') as unknown as {
            (buffer: Buffer): Promise<{ text: string; [key: string]: unknown }>;
          };
          
          const arrayBuffer = await fileData.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          
          // 调用解析函数
          const pdfData = await pdfParse(buffer);
          text = pdfData.text || '';
        } catch (pdfError: unknown) {
          // 如果 pdf-parse 失败，尝试备用方案
          const error = pdfError as Record<string, unknown>;
          if ((error.message as string)?.includes('DOMMatrix') || (error.message as string)?.includes('Canvas') || (error.message as string)?.includes('not a function')) {
            // 返回错误提示，引导用户使用客户端提取
              text = `[PDF 文本提取失败]\n\n文件: ${doc.file_name}\n错误: 服务器端 PDF 解析不支持此文档格式。\n\n建议：\n1. 在文档查看器中使用"提取文本"功能（客户端处理）\n2. 或将 PDF 转换为纯文本后重新上传\n\n技术细节: ${error.message}`;
          } else {
            throw pdfError;
          }
        }
      } else if (doc.file_type === 'text/plain') {
        text = await fileData.text();
      } else {
        throw new Error(`Unsupported file type: ${doc.file_type}`);
      }

      // 清洗文本，保留换行符和段落
      const cleanText = sanitizeHtml(text, {
        allowedTags: [],
        allowedAttributes: {},
      }).trim().replace(/\n{3,}/g, '\n\n'); // 压缩多余的空行为最多两个换行

      if (!cleanText) throw new Error('No text extracted from document');

      return NextResponse.json({
        success: true,
        data: { text: cleanText },
      });
    }
    
    // 如果只提供了 documentUrl 和 fileName（来自 DocumentViewer）
    if (documentUrl && fileName) {
      // 简化版：返回提示信息
      const mockText = `Text extraction from URL: ${fileName}\n\nNote: Full PDF text extraction requires the document to be processed through the database.\n\nTo enable text extraction:\n1. Upload the document through the upload interface\n2. The document will be stored in the database\n3. Then use the extract function with documentId`;
      
      return NextResponse.json({
        success: true,
        data: { text: mockText },
      });
    }
    
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}