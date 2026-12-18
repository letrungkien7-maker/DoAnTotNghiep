import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listingService } from '@/services/listing.service';
import { interactionService } from '@/services/interaction.service';
import { apiClient } from '@/services/api';

vi.mock('@/services/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('Listing & Interaction Services Data Unboxing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listingService.getMyListings', () => {
    it('extracts items array when backend returns PaginatedResponse structure', async () => {
      const mockItems = [
        { id: 1, title: 'Căn hộ Hà Nội', price: 2000000000, area: 50, status: 'APPROVED' },
        { id: 2, title: 'Nhà phố Đống Đa', price: 5000000000, area: 70, status: 'APPROVED' },
      ];

      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            items: mockItems,
            total: 2,
            page: 1,
            size: 10,
            pages: 1,
          },
          message: 'Success',
        },
      });

      const result = await listingService.getMyListings();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(apiClient.get).toHaveBeenCalledWith('/listings/my/all');
    });

    it('returns array directly if backend returns a plain array', async () => {
      const mockItems = [{ id: 3, title: 'Đất nền', price: 1000000000, area: 100, status: 'APPROVED' }];

      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockItems,
          message: 'Success',
        },
      });

      const result = await listingService.getMyListings();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(3);
    });

    it('returns empty array when data is null or empty', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: null,
          message: 'Empty',
        },
      });

      const result = await listingService.getMyListings();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(0);
    });
  });

  describe('interactionService.getFavorites', () => {
    it('extracts items array when backend returns PaginatedResponse', async () => {
      const mockFavs = [
        { id: 10, title: 'Villa Biển', price: 15000000000, area: 300, status: 'APPROVED' },
      ];

      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            items: mockFavs,
            total: 1,
            page: 1,
            size: 10,
            pages: 1,
          },
          message: 'Success',
        },
      });

      const result = await interactionService.getFavorites();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(10);
      expect(apiClient.get).toHaveBeenCalledWith('/favorites');
    });

    it('returns array directly when backend returns plain array', async () => {
      const mockFavs = [{ id: 11, title: 'Chung cư 1PN', price: 1500000000, area: 45, status: 'APPROVED' }];

      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockFavs,
          message: 'Success',
        },
      });

      const result = await interactionService.getFavorites();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
    });
  });

  describe('interactionService.getReceivedInquiries', () => {
    it('extracts items array when backend returns PaginatedResponse', async () => {
      const mockInquiries = [
        {
          id: 1,
          listing_id: 101,
          listing_title: 'Căn hộ Golden Palace',
          sender_name: 'Nguyễn Văn A',
          sender_phone: '0901234567',
          message: 'Tôi muốn xem nhà chiều nay',
          status: 'NEW' as const,
          created_at: '2026-03-01T10:00:00Z',
        },
      ];

      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            items: mockInquiries,
            total: 1,
            page: 1,
            size: 10,
            pages: 1,
          },
          message: 'Success',
        },
      });

      const result = await interactionService.getReceivedInquiries();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('NEW');
      expect(result[0].sender_name).toBe('Nguyễn Văn A');
      expect(apiClient.get).toHaveBeenCalledWith('/inquiries/received');
    });
  });
});
