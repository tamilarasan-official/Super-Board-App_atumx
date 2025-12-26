/**
 * User Service
 * Business logic for user management
 */

import { getPrismaClient } from '../../config/database';
import { cache } from '../../config/redis';
import { hashPassword, comparePassword } from '../../utils/encryption';
import { uploadToS3, deleteFromS3, generateFileKey } from '../../config/aws';
import { logger } from '../../utils/logger';
import { NotFoundError, BadRequestError, ConflictError } from '../../middleware/error.middleware';

interface UpdateProfileInput {
  fullName?: string;
  avatarUrl?: string;
}

interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    projects: number;
    boards: number;
  };
}

class UserService {
  private prisma = getPrismaClient();
  private readonly CACHE_TTL = 300; // 5 minutes

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserProfile> {
    // Check cache first
    const cached = await cache.get<UserProfile>(`user:${userId}`);
    if (cached) return cached;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            projects: true,
            boards: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Cache result
    await cache.set(`user:${userId}`, user, this.CACHE_TTL);

    return user;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: input.fullName,
        avatarUrl: input.avatarUrl,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Invalidate cache
    await cache.del(`user:${userId}`);

    return user;
  }

  /**
   * Upload user avatar
   */
  async uploadAvatar(userId: string, file: Express.Multer.File): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Delete old avatar if exists
    if (user.avatarUrl && user.avatarUrl.includes('s3')) {
      try {
        const oldKey = user.avatarUrl.split('/').slice(-3).join('/');
        await deleteFromS3(oldKey);
      } catch (error) {
        logger.warn('Failed to delete old avatar:', error);
      }
    }

    // Upload new avatar
    const key = generateFileKey(userId, 'avatars', file.originalname);
    const result = await uploadToS3({
      key,
      body: file.buffer,
      contentType: file.mimetype,
      isPublic: true,
    });

    // Update user
    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: result.url },
    });

    // Invalidate cache
    await cache.del(`user:${userId}`);

    return result.url;
  }

  /**
   * Change user password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify current password
    const isValid = await comparePassword(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new BadRequestError('Current password is incorrect');
    }

    // Hash new password
    const passwordHash = await hashPassword(newPassword);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    // Revoke all refresh tokens
    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { revoked: true },
    });

    logger.info(`Password changed for user: ${userId}`);
  }

  /**
   * Delete user account
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true, avatarUrl: true },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify password
    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      throw new BadRequestError('Password is incorrect');
    }

    // Delete avatar from S3 if exists
    if (user.avatarUrl && user.avatarUrl.includes('s3')) {
      try {
        const key = user.avatarUrl.split('/').slice(-3).join('/');
        await deleteFromS3(key);
      } catch (error) {
        logger.warn('Failed to delete avatar:', error);
      }
    }

    // Delete user (cascade will delete related records)
    await this.prisma.user.delete({
      where: { id: userId },
    });

    // Invalidate cache
    await cache.del(`user:${userId}`);

    logger.info(`User account deleted: ${userId}`);
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<{
    projectsCount: number;
    boardsCount: number;
    publicProjectsCount: number;
    totalLikes: number;
  }> {
    const [projectsCount, boardsCount, publicProjects] = await Promise.all([
      this.prisma.project.count({ where: { userId } }),
      this.prisma.board.count({ where: { userId } }),
      this.prisma.project.findMany({
        where: { userId, isPublic: true },
        select: { likesCount: true },
      }),
    ]);

    const totalLikes = publicProjects.reduce((sum, p) => sum + p.likesCount, 0);

    return {
      projectsCount,
      boardsCount,
      publicProjectsCount: publicProjects.length,
      totalLikes,
    };
  }
}

export default new UserService();
