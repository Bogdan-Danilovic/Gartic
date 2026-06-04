import { toast } from 'sonner';

export const gameToast = {
  connectionLost: () =>
    toast.error('Konekcija prekinuta — pokušavam ponovo...', {
      duration: Infinity,
      id: 'connection-lost',
    }),

  connectionRestored: () => {
    toast.dismiss('connection-lost');
    toast.success('Konekcija obnovljena', { duration: 3000 });
  },

  error: (message: string) => toast.error(message, { duration: 4000 }),
};
