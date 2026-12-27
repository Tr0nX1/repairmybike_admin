'use client';

import { useAuthStore } from '@/store/auth.store';

export const usePermissions = () => {
  const user = useAuthStore((state) => state.user);
  
  const role = user?.role || 'staff';
  const isSuperuser = Boolean(user?.is_superuser);
  const isManager = Boolean(user?.is_manager);
  const isAdmin = role === 'admin' || isSuperuser || isManager;
  const isStaff = !isAdmin && (role === 'staff' || Boolean(user?.is_staff));

  const permissionsMap: Record<string, boolean> = {
    'edit:inventory': isAdmin,
    'view:logs': isSuperuser,
    'view:payments': isAdmin,
    'view:reports': isAdmin,
    'manage:staff': isAdmin,
    'view:settings': isAdmin,
    'assign:mechanic': isAdmin,
    'update:booking_status': isAdmin || isStaff,
    'verify:cash': isAdmin,
  };

  const can = (action: string) => {
    return permissionsMap[action] || false;
  };

  return {
    isSuperuser,
    isManager,
    isAdmin,
    isStaff,
    role,
    can,
  };
};
