// my-app/app/api/delete/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/app/lib/supabase';

export async function POST(request: Request) {
  try {
    const { documentId, storagePath } = await request.json();

    if (!documentId && !storagePath) {
      return NextResponse.json({ error: 'Missing documentId or storagePath' }, { status: 400 });
    }

    // 1. 删除数据库中的摘要
    if (documentId) {
      const { error: sumErr } = await supabase
        .from('summaries')
        .delete()
        .eq('document_id', documentId);
      if (sumErr) console.warn('summaries delete warning:', sumErr.message);
    }

    // 2. 删除数据库中的文档记录，并用 .select() 验证是否真正删除
    let dbDeleted = false;
    if (documentId) {
      const { data: deleted, error: docErr } = await supabase
        .from('documents')
        .delete()
        .eq('id', documentId)
        .select();

      if (docErr) {
        console.error('documents delete error:', docErr);
        return NextResponse.json({ error: `DB delete failed: ${docErr.message}` }, { status: 500 });
      }

      dbDeleted = (deleted?.length ?? 0) > 0;
      console.log('DB delete result: deleted', deleted?.length, 'rows, dbDeleted =', dbDeleted);

      // 验证：再查一次，确认记录不存在
      if (!dbDeleted) {
        const { data: check } = await supabase
          .from('documents')
          .select('id')
          .eq('id', documentId)
          .maybeSingle();

        if (check) {
          console.error('Row still exists after delete — RLS is likely blocking DELETE');
          return NextResponse.json(
            { error: 'Delete blocked by database policy (RLS). Please enable DELETE policy for the documents table in Supabase.' },
            { status: 403 }
          );
        }
        // 如果 check 为 null，说明记录确实不存在，可能之前已被删除
        dbDeleted = true;
      }
    }

    // 3. 删除存储桶文件
    if (storagePath) {
      const { error: storageErr } = await supabase.storage
        .from('Task 2')
        .remove([storagePath]);
      if (storageErr) {
        console.warn('Storage delete warning:', storageErr.message);
      }
    }

    return NextResponse.json({ success: true, dbDeleted });
  } catch (error) {
    console.error('Delete API error:', error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
