import api from './api';

export type ReturnReason =
  | 'defective'
  | 'wrong_item'
  | 'not_as_described'
  | 'changed_mind'
  | 'size_fit'
  | 'arrived_late'
  | 'other';

export const RETURN_REASONS: { value: ReturnReason; label: string }[] = [
  { value: 'defective', label: 'Damaged or defective' },
  { value: 'wrong_item', label: 'Wrong item received' },
  { value: 'not_as_described', label: 'Not as described' },
  { value: 'size_fit', label: 'Wrong size or fit' },
  { value: 'arrived_late', label: 'Arrived too late' },
  { value: 'changed_mind', label: 'Changed my mind' },
  { value: 'other', label: 'Other' },
];

export interface CreateReturnData {
  orderId: string;
  // Name and price are required by the API but always replaced with the order's values
  items: { productId: string; productName: string; quantity: number; price: number; image?: string }[];
  reason: ReturnReason;
  reasonDetail?: string;
}

const returnsApi = {
  async create(data: CreateReturnData) {
    const response = await api.post('/returns', data);
    return response.data;
  },

  async getMine(params: { page?: number; limit?: number } = {}) {
    const response = await api.get('/returns/my', { params });
    return response.data;
  },
};

export default returnsApi;
