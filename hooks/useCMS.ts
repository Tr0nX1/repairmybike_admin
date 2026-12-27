'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient, { get, post, patch, del } from '@/lib/api-client';
import { ApiResponse, PaginatedResponse } from '@/types/api';
import { toast } from 'sonner';

export interface Banner {
  id: number;
  title: string;
  image_url: string;
  link_url?: string;
  is_active: boolean;
  display_order: number;
  start_date?: string;
  end_date?: string;
}

export const useCMS = () => {
  const queryClient = useQueryClient();

  const bannersQuery = useQuery<Banner[]>({
    queryKey: ['banners'],
    queryFn: async () => {
      const response = await get<Banner[] | PaginatedResponse<Banner> | ApiResponse<Banner[]>>('/api/cms/banners/');
      if (Array.isArray(response)) return response;
      if ('results' in response && Array.isArray(response.results)) return response.results;
      if ('data' in response && Array.isArray(response.data)) return response.data;
      return [];
    },
  });

  const createBanner = useMutation({
    mutationFn: (data: FormData | Partial<Banner>) => {
      if (data instanceof FormData) {
        return apiClient.post<ApiResponse<Banner>>('/api/cms/banners/', data, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }) as any;
      }
      return post<ApiResponse<Banner>>('/api/cms/banners/', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
      toast.success('Banner created successfully');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to create banner')
  });

  const updateBanner = useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormData | Partial<Banner> }) => {
      if (data instanceof FormData) {
        return apiClient.patch<ApiResponse<Banner>>(`/api/cms/banners/${id}/`, data, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }) as any;
      }
      return patch<ApiResponse<Banner>>(`/api/cms/banners/${id}/`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
      toast.success('Banner updated');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to update banner')
  });

  const deleteBanner = useMutation({
    mutationFn: (id: number) => del(`/api/cms/banners/${id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
      toast.success('Banner removed');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to delete banner')
  });

  return {
    banners: bannersQuery.data || [],
    isLoading: bannersQuery.isLoading,
    createBanner,
    updateBanner,
    deleteBanner
  };
};
