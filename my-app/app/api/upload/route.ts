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
      .from('Task 2')
      .upload(uniqueFileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw new Error(uploadError.message);

    // 获取文件公网地址
    const { data: publicUrlData } = supabase.storage
      .from('Task 2')
      .getPublicUrl(uploadData.path);

    // ========== 新增：插入文件元数据到 Postgres 数据库 ==========
    const { error: dbError } = await supabase
      .from('documents')  // 对应你创建的 documents 表
      .insert([
        {
          file_name: file.name,          // 原始文件名
          storage_path: uploadData.path, // 文件在存储桶的路径（唯一）
          public_url: publicUrlData.publicUrl, // 公网访问地址
          file_size: file.size,          // 文件大小（字节）
          file_type: file.type,          // 文件类型（如 application/pdf）
        },
      ]);

    // 数据库插入失败则抛出错误
    if (dbError) throw new Error(`Database insert failed: ${dbError.message}`);
    // ========== 结束 ==========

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