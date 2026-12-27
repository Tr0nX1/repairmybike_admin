'use client';

import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api-client';

export const useSubscriptionDetail = (id?: number) => {
  return useQuery<any>({
    queryKey: ['subscriptions', id],
    queryFn: async () => {
      const response = await get<any>(`/api/subscriptions/subscriptions/${id}/`);
      return response?.data ?? response;
    },
    enabled: !!id,
  });
};
