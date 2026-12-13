import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

// DigitalOcean Spaces configuration
const s3Client = new S3Client({
  endpoint: process.env.DO_SPACES_ENDPOINT || 'https://sfo3.digitaloceanspaces.com',
  region: 'us-east-1', // Required by S3 SDK but not used by DO Spaces
  forcePathStyle: false,
  credentials: {
    accessKeyId: process.env.DO_SPACES_ACCESS_KEY || '',
    secretAccessKey: process.env.DO_SPACES_SECRET_KEY || '',
  },
});

const BUCKET_NAME = process.env.DO_SPACES_BUCKET || 'kmercartimages';
const CDN_ENDPOINT = process.env.DO_SPACES_CDN_ENDPOINT || `https://${BUCKET_NAME}.sfo3.digitaloceanspaces.com`;

// Allowed image types
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};
const ALLOWED_FOLDERS = ['productImages', 'profileImages', 'general'];
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3008/api';

type AuthUser = { id: string; role: string };

/** Verify the caller's access token against the backend; null if missing or invalid */
async function getUser(req: NextRequest): Promise<AuthUser | null> {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  try {
    const res = await fetch(`${API_URL}/auth/profile`, {
      headers: { Authorization: auth },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const user = await res.json();
    const id = user?._id ?? user?.id;
    return id ? { id: String(id), role: user.role } : null;
  } catch {
    return null;
  }
}

const unauthorized = () => NextResponse.json({ error: 'Please log in to upload images' }, { status: 401 });

/** Keys are namespaced per user: <folder>/<userId>/<uuid>.<ext> */
function buildKey(folder: string, userId: string, type: string) {
  const safeFolder = ALLOWED_FOLDERS.includes(folder) ? folder : 'general';
  const fileName = `${uuidv4()}.${EXTENSIONS[type] ?? 'jpg'}`;
  return { key: `${safeFolder}/${userId}/${fileName}`, fileName };
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'general';

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: JPEG, PNG, GIF, WebP' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB' },
        { status: 400 }
      );
    }

    // Generate unique filename (extension from the validated type, not the client's filename)
    const { key, fileName } = buildKey(folder, user.id, file.type);

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to DigitalOcean Spaces
    const uploadCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type,
      ACL: 'public-read',
    });

    await s3Client.send(uploadCommand);

    // Construct the public URL
    const imageUrl = `${CDN_ENDPOINT}/${key}`;

    return NextResponse.json({
      success: true,
      url: imageUrl,
      key: key,
      filename: fileName,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

// Handle multiple file uploads
export async function PUT(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const formData = await req.formData();
    const files = formData.getAll('files') as File[];
    const folder = (formData.get('folder') as string) || 'general';

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    if (files.length > 10) {
      return NextResponse.json(
        { error: 'Maximum 10 files allowed per upload' },
        { status: 400 }
      );
    }

    const uploadResults = [];

    for (const file of files) {
      // Validate each file
      if (!ALLOWED_TYPES.includes(file.type)) {
        continue; // Skip invalid files
      }

      if (file.size > MAX_FILE_SIZE) {
        continue; // Skip files that are too large
      }

      const { key, fileName } = buildKey(folder, user.id, file.type);

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uploadCommand = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        ACL: 'public-read',
      });

      await s3Client.send(uploadCommand);

      uploadResults.push({
        url: `${CDN_ENDPOINT}/${key}`,
        key: key,
        filename: fileName,
        originalName: file.name,
        size: file.size,
        type: file.type,
      });
    }

    return NextResponse.json({
      success: true,
      uploaded: uploadResults.length,
      files: uploadResults,
    });
  } catch (error) {
    console.error('Multiple upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload files' },
      { status: 500 }
    );
  }
}

// Delete an image
export async function DELETE(req: NextRequest) {
  try {
    // Deleting from the bucket is admin-only (the app itself never deletes uploads)
    const user = await getUser(req);
    if (!user) return unauthorized();
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can delete files' }, { status: 403 });
    }

    const { key } = await req.json();

    if (!key) {
      return NextResponse.json(
        { error: 'No key provided' },
        { status: 400 }
      );
    }

    const deleteCommand = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    await s3Client.send(deleteCommand);

    return NextResponse.json({
      success: true,
      message: 'File deleted successfully',
    });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}
