import axios, { AxiosResponse } from 'axios';
import { refreshAccessToken } from './api';

// Use the frontend API route which uploads to DigitalOcean Spaces
// This keeps the DO credentials secure on the server side
const UPLOAD_API_URL = '/api/upload';

export interface UploadedFile {
  url: string;
  key: string;
  filename: string;
  originalName?: string;
  size: number;
  type: string;
}

export interface SingleUploadResponse {
  success: boolean;
  url: string;
  key: string;
  filename: string;
  size: number;
  type: string;
}

export interface MultipleUploadResponse {
  success: boolean;
  uploaded: number;
  files: UploadedFile[];
}

/** The upload route checks the user's login, so send the same access token the API client uses */
function authHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Run an upload request; if the login has expired, refresh it once and try again */
async function withAuthRetry<T>(send: () => Promise<AxiosResponse<T>>): Promise<AxiosResponse<T>> {
  try {
    return await send();
  } catch (err: any) {
    if (err?.response?.status !== 401) throw err;
    const token = await refreshAccessToken().catch(() => null);
    if (!token) throw err;
    return send();
  }
}

class UploadApiService {
  async uploadSingleImage(file: File, folder: string = 'productImages'): Promise<SingleUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const response = await withAuthRetry(() =>
      axios.post<SingleUploadResponse>(UPLOAD_API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...authHeaders(),
        },
      }),
    );

    return response.data;
  }

  async uploadMultipleImages(files: File[], folder: string = 'productImages'): Promise<MultipleUploadResponse> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    formData.append('folder', folder);

    const response = await withAuthRetry(() =>
      axios.put<MultipleUploadResponse>(UPLOAD_API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...authHeaders(),
        },
      }),
    );

    return response.data;
  }

  async uploadProfileImage(file: File): Promise<SingleUploadResponse> {
    return this.uploadSingleImage(file, 'profileImages');
  }

  async deleteImage(key: string): Promise<{ success: boolean; message: string }> {
    const response = await withAuthRetry(() =>
      axios.delete(UPLOAD_API_URL, {
        headers: authHeaders(),
        data: { key },
      }),
    );

    return response.data;
  }
}

export const uploadApi = new UploadApiService();
export default uploadApi;
