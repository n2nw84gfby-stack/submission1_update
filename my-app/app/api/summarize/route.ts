// my-app/app/api/summarize/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/app/lib/supabase';

// 豆包 API 配置
const DOUBAO_API_KEY = process.env.DOUBAO_API_KEY;
const DOUBAO_API_ENDPOINT = process.env.DOUBAO_API_ENDPOINT || 'https://ark.cn-beijing.volces.com/api/v3/responses';
const DOUBAO_MODEL = process.env.DOUBAO_MODEL || 'doubao-seed-1-8-251228';

export async function POST(request: Request) {
  try {
    if (!DOUBAO_API_KEY) throw new Error('豆包 API Key 未配置');
    const { documentId } = await request.json();
    if (!documentId) return NextResponse.json({ error: '缺少 documentId' }, { status: 400 });

    // 提取文本（构建完整的 URL）
    // 在服务器端需要完整 URL，不能使用相对路径
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;
    
    const extractRes = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId }),
    });
    const extractData = await extractRes.json();
    if (!extractRes.ok) throw new Error(extractData.error || '文本提取失败');

    // 调用豆包 API 生成摘要
    const response = await fetch(DOUBAO_API_ENDPOINT, {
      headers: {
        'Authorization': `Bearer ${DOUBAO_API_KEY}`,
        'Content-Type': 'application/json'
      },
      method: 'POST',
      body: JSON.stringify({
        model: DOUBAO_MODEL,
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text: `请为以下文档生成简洁的Markdown格式摘要，包含关键信息、核心观点和重要数据：\n\n${extractData.data.text.slice(0, 4000)}`
              }
            ]
          }
        ]
      })
    });

    const result = await response.json();
    if (!response.ok) {
      console.error('豆包 API 错误:', result);
      throw new Error(result.error?.message || result.message || '豆包 API 调用失败');
    }

    // 调试：打印完整响应
    console.log('豆包 API 完整响应:', JSON.stringify(result, null, 2));

    // 解析豆包的响应格式 - 尝试多种可能的路径
    let summary = '';
    
    // 豆包 API 响应格式：output[0].summary[0].text
    if (Array.isArray(result.output) && result.output[0]?.summary?.[0]?.text) {
      summary = result.output[0].summary[0].text;
    } else if (result.output?.choices?.[0]?.message?.content) {
      summary = result.output.choices[0].message.content;
    } else if (result.choices?.[0]?.message?.content) {
      summary = result.choices[0].message.content;
    } else if (typeof result.output === 'string') {
      summary = result.output;
    } else if (result.result) {
      summary = result.result;
    } else if (result.content) {
      summary = result.content;
    } else {
      console.error('无法解析豆包响应:', result);
      summary = '无法生成摘要：API 响应格式不符合预期';
    }

    console.log('解析的摘要内容:', summary);

    // 存储到数据库 - 先查询是否存在
    const { data: existing } = await supabase
      .from('summaries')
      .select('id')
      .eq('document_id', documentId)
      .single();

    let dbError;
    if (existing) {
      // 更新现有记录
      const { error } = await supabase
        .from('summaries')
        .update({ summary_text: summary, updated_at: new Date().toISOString() })
        .eq('document_id', documentId);
      dbError = error;
    } else {
      // 插入新记录
      const { error } = await supabase
        .from('summaries')
        .insert([{ document_id: documentId, summary_text: summary }]);
      dbError = error;
    }

    if (dbError) {
      console.error('数据库存储错误:', dbError);
      throw new Error(`Failed to store summary: ${dbError.message}`);
    }

    return NextResponse.json({ success: true, summary });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}