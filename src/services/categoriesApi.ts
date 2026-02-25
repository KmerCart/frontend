import axios from 'axios';
import { Category } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const categoriesApi = {
  async getTree(): Promise<Category[]> {
    const response = await axios.get(`${API_URL}/categories/tree`);
    return response.data;
  },

  async getRoots(): Promise<Category[]> {
    const response = await axios.get(`${API_URL}/categories/roots`);
    return response.data;
  },

  async getAll(includeInactive = false): Promise<Category[]> {
    const response = await axios.get(
      `${API_URL}/categories${includeInactive ? '?includeInactive=true' : ''}`
    );
    return response.data;
  },

  async getBySlug(slug: string): Promise<Category> {
    const response = await axios.get(`${API_URL}/categories/slug/${slug}`);
    return response.data;
  },

  async getById(id: string): Promise<Category> {
    const response = await axios.get(`${API_URL}/categories/${id}`);
    return response.data;
  },

  async getSubcategories(parentId: string): Promise<Category[]> {
    const response = await axios.get(`${API_URL}/categories/${parentId}/subcategories`);
    return response.data;
  },
};

export default categoriesApi;
