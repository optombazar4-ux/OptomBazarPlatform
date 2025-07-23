import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number;
  phoneNumber: string;
  fullName: string | null;
}

interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
}

export function useAuth() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: authData, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      const response = await fetch('/api/auth/me');
      return await response.json() as AuthResponse;
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });
      return await response.json() as AuthResponse;
    },
    onSuccess: () => {
      queryClient.setQueryData(['/api/auth/me'], null);
      toast({
        title: "Chiqildi",
        description: "Tizimdan muvaffaqiyatli chiqdingiz.",
      });
    },
    onError: () => {
      toast({
        title: "Xatolik",
        description: "Tizimdan chiqishda xatolik yuz berdi.",
        variant: "destructive",
      });
    },
  });

  const logout = () => {
    logoutMutation.mutate();
  };

  const isAuthenticated = authData?.success && authData?.user;
  const user = authData?.user || null;

  return {
    user,
    isAuthenticated,
    isLoading,
    logout,
    isLoggingOut: logoutMutation.isPending,
  };
}