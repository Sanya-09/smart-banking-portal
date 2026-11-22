import apiClient from './client';
import { BankingProduct } from '../types/product';

export const productsApi = {
  getProducts: async (category?: string): Promise<BankingProduct[]> => {
    const params = category ? { category } : undefined;
    const { data } = await apiClient.get<BankingProduct[]>('/products', { params });
    return data;
  },

  getProductById: async (id: string): Promise<BankingProduct> => {
    const { data } = await apiClient.get<BankingProduct>(`/products/${id}`);
    return data;
  },
};
