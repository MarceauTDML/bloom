import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListNotificationsQuery } from './notifications.validators';

export const notificationsRepo = {
  async findManyByUserPaginated(userId: string, query: ListNotificationsQuery) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(query.unreadOnly ? { isRead: false } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.notification.count({ where }),
    ]);

    return { items, total };
  },

  async countUnread(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },

  async findByIdForUser(id: string, userId: string) {
    return prisma.notification.findFirst({
      where: { id, userId },
    });
  },

  async markAsRead(id: string) {
    return prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  },

  async markAllAsRead(userId: string): Promise<number> {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
    return result.count;
  },

  async deleteById(id: string): Promise<void> {
    await prisma.notification.delete({
      where: { id },
    });
  },
};
