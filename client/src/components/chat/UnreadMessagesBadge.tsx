import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';

interface UnreadMessagesBadgeProps {
  className?: string;
}

export default function UnreadMessagesBadge({ className }: UnreadMessagesBadgeProps) {
  // Fetch unread message count
  const { data } = useQuery({
    queryKey: ['/api/messages/unread'],
    queryFn: async () => {
      const res = await fetch('/api/messages/unread');
      if (!res.ok) throw new Error('Failed to fetch unread messages count');
      return res.json() as Promise<{ count: number }>;
    },
    refetchInterval: 10000, // Poll every 10 seconds
  });

  if (!data || data.count === 0) return null;

  return (
    <Badge 
      className={`bg-destructive text-destructive-foreground animate-pulse-subtle ${className}`}
      variant="outline"
    >
      {data.count > 99 ? '99+' : data.count}
    </Badge>
  );
}