import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { InquiriesPage } from '@/pages/InquiriesPage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { MyListingsPage } from '@/pages/MyListingsPage';
import { interactionService } from '@/services/interaction.service';
import { listingService } from '@/services/listing.service';
import { AuthProvider } from '@/context/AuthContext';
import { Inquiry, ListingCard as ListingCardType } from '@/types';

vi.mock('@/services/interaction.service', () => ({
  interactionService: {
    getReceivedInquiries: vi.fn(),
    updateInquiryStatus: vi.fn(),
    getFavorites: vi.fn(),
    toggleFavorite: vi.fn(),
  },
}));

vi.mock('@/services/listing.service', () => ({
  listingService: {
    getMyListings: vi.fn(),
    toggleVisibility: vi.fn(),
    renewListing: vi.fn(),
    deleteListing: vi.fn(),
  },
}));

describe('Pages White-Screen Prevention and UI Behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('InquiriesPage', () => {
    it('renders inquiries with NEW status badge and contact action button without crashing', async () => {
      const mockInquiries = [
        {
          id: 1,
          listing_id: 101,
          listing_title: 'Căn hộ Studio Cầu Giấy',
          sender_name: 'Trần Thị B',
          sender_phone: '0987654321',
          sender_email: 'b@example.com',
          message: 'Căn này còn không bạn?',
          status: 'NEW' as const,
          created_at: '2026-03-01T12:00:00Z',
        },
      ];

      vi.mocked(interactionService.getReceivedInquiries).mockResolvedValueOnce(mockInquiries);

      render(
        <MemoryRouter>
          <InquiriesPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Căn hộ Studio Cầu Giấy')).toBeInTheDocument();
      });

      expect(screen.getByText('Trần Thị B')).toBeInTheDocument();
      expect(screen.getByText('Chờ liên hệ')).toBeInTheDocument();
      expect(screen.getByText('Đánh dấu đã liên hệ')).toBeInTheDocument();
    });

    it('renders correctly without crashing even if service returns wrapped paginated data object', async () => {
      const wrappedData = {
        items: [
          {
            id: 2,
            listing_id: 102,
            listing_title: 'Nhà riêng Đống Đa',
            sender_name: 'Lê Văn C',
            sender_phone: '0912345678',
            message: 'Xin giá tốt',
            status: 'PENDING' as const,
            created_at: '2026-03-02T12:00:00Z',
          },
        ],
      };

      vi.mocked(interactionService.getReceivedInquiries).mockResolvedValueOnce(wrappedData as unknown as Inquiry[]);

      render(
        <MemoryRouter>
          <InquiriesPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Nhà riêng Đống Đa')).toBeInTheDocument();
      });
      expect(screen.getByText('Chờ liên hệ')).toBeInTheDocument();
    });
  });

  describe('FavoritesPage', () => {
    it('renders favorite listings without white screen even if service returns wrapped object', async () => {
      const wrappedFavs = {
        items: [
          {
            id: 201,
            title: 'Biệt thự Tây Hồ',
            price: 25000000000,
            price_unit: 'TOTAL',
            area: 250,
            bedrooms: 4,
            bathrooms: 4,
            address_text: 'Quảng An',
            district: 'Tây Hồ',
            province: 'Hà Nội',
            category_id: 2,
            category_name: 'Biệt thự',
            transaction_type: 'SALE' as const,
            status: 'APPROVED' as const,
            thumbnail_url: 'https://example.com/thumb.jpg',
            view_count: 50,
            published_at: '2026-01-01T00:00:00Z',
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      };

      vi.mocked(interactionService.getFavorites).mockResolvedValueOnce(wrappedFavs as unknown as ListingCardType[]);

      render(
        <AuthProvider>
          <MemoryRouter>
            <FavoritesPage />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Biệt thự Tây Hồ')).toBeInTheDocument();
      });
    });
  });

  describe('MyListingsPage', () => {
    it('renders user listings without white screen when service returns wrapped object', async () => {
      const wrappedListings = {
        items: [
          {
            id: 301,
            title: 'Nhà mặt phố Ba Đình',
            price: 18000000000,
            price_unit: 'TOTAL',
            area: 120,
            bedrooms: 3,
            bathrooms: 2,
            address_text: 'Kim Mã',
            district: 'Ba Đình',
            province: 'Hà Nội',
            category_id: 3,
            category_name: 'Nhà phố',
            transaction_type: 'SALE' as const,
            status: 'APPROVED' as const,
            thumbnail_url: 'https://example.com/thumb2.jpg',
            view_count: 120,
            published_at: '2026-01-01T00:00:00Z',
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      };

      vi.mocked(listingService.getMyListings).mockResolvedValueOnce(wrappedListings as unknown as ListingCardType[]);

      render(
        <AuthProvider>
          <MemoryRouter>
            <MyListingsPage />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Nhà mặt phố Ba Đình')).toBeInTheDocument();
      });
    });
  });
});
