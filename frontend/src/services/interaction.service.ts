import { apiClient } from './api';
import { ApiResponse, Inquiry, InquiryCreatePayload, ListingCard, PaginatedData } from '@/types';

export interface FavoriteToggleResult {
  listing_id: number;
  is_favorited: boolean;
  message: string;
}

export const interactionService = {
  async toggleFavorite(listingId: number): Promise<FavoriteToggleResult> {
    const res = await apiClient.post<ApiResponse<FavoriteToggleResult>>(`/favorites/${listingId}`);
    return res.data.data;
  },

  async getFavorites(): Promise<ListingCard[]> {
    const res = await apiClient.get<ApiResponse<PaginatedData<ListingCard> | ListingCard[]>>('/favorites');
    const data = res.data.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray((data as PaginatedData<ListingCard>).items)) {
      return (data as PaginatedData<ListingCard>).items;
    }
    return [];
  },

  async sendInquiry(payload: InquiryCreatePayload): Promise<Inquiry> {
    const res = await apiClient.post<ApiResponse<Inquiry>>('/inquiries', payload);
    return res.data.data;
  },

  async getReceivedInquiries(): Promise<Inquiry[]> {
    const res = await apiClient.get<ApiResponse<PaginatedData<Inquiry> | Inquiry[]>>('/inquiries/received');
    const data = res.data.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray((data as PaginatedData<Inquiry>).items)) {
      return (data as PaginatedData<Inquiry>).items;
    }
    return [];
  },

  async updateInquiryStatus(id: number, status: 'CONTACTED' | 'CLOSED'): Promise<Inquiry> {
    const res = await apiClient.patch<ApiResponse<Inquiry>>(`/inquiries/${id}/status`, { status });
    return res.data.data;
  },
};
