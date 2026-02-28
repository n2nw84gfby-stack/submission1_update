// my-app/app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/app/lib/supabase';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file selected' }, { status: 400 });
    }

    // 生成唯一文件名（避免重复）
    const uniqueFileName = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;

    // 上传到 Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(uniqueFileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw new Error(uploadError.message);

    // 获取文件公网地址
    const { data: publicUrlData } = supabase.storage
      .from('documents')
      .getPublicUrl(uploadData.path);

    return NextResponse.json({
      success: true,
      data: {
        fileName: file.name,
        storagePath: uploadData.path,
        publicUrl: publicUrlData.publicUrl,
        fileSize: file.size,
        fileType: file.type,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}