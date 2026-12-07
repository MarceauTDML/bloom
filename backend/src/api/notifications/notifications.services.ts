import { AppError } from '../../types/api.types';
import { notificationsRepo } from './notifications.repo';
import { ListNotificationsQuery } from './notifications.validators';

export const notificationsService = {
  async listForUser(userId: string, query: ListNotificationsQuery) {
    return notificationsRepo.findManyByUserPaginated(userId, query);
  },

  async getUnreadCount(userId: string): Promise<{ unreadCount: number }> {
    const unreadCount = await notificationsRepo.countUnread(userId);
    return { unreadCount };
  },

  async markAsRead(id: string, userId: string) {
    const existing = await notificationsRepo.findByIdForUser(id, userId);
    if (!existing) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification introuvable.');
    }

    if (existing.isRead) {
      return existing;
    }

    return notificationsRepo.markAsRead(id);
  },

  async markAllAsRead(userId: string): Promise<{ updatedCount: number }> {
    const updatedCount = await notificationsRepo.markAllAsRead(userId);
    return { updatedCount };
  },

  async remove(id: string, userId: string): Promise<void> {
    const existing = await notificationsRepo.findByIdForUser(id, userId);
    if (!existing) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification introuvable.');
    }
    await notificationsRepo.deleteById(id);
  },
};
