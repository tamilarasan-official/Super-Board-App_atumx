/**
 * Auth Service
 * Business logic for authentication
 */

import { Prisma } from '@prisma/client';
import { getPrismaClient } from '../../config/database';
import { cache } from '../../config/redis';
import {
  generateTokenPair,
  verifyRefreshToken,
  generateAccessToken,
} from '../../config/jwt';
import {
  hashPassword,
  comparePassword,
  generateToken,
  hashToken,
  generateEmailVerificationToken,
  generatePasswordResetToken,
} from '../../utils/encryption';
import { logger } from '../../utils/logger';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
} from '../../middleware/error.middleware';

// Types
interface RegisterInput {
  email: string;
  password: string;
  fullName?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface UserResponse {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: Date;
}

class AuthService {
  private prisma = getPrismaClient();

  /**
   * Register a new user
   */
  async register(input: RegisterInput): Promise<{ user: UserResponse; tokens: AuthTokens }> {
    const { email, password, fullName } = input;

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        fullName,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const tokens = generateTokenPair({ userId: user.id, email: user.email });

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    // Generate email verification token
    const verificationToken = await this.createEmailVerificationToken(user.email);

    // TODO: Send verification email
    logger.info(`Verification token for ${user.email}: ${verificationToken}`);

    // Log analytics event
    await this.logEvent(user.id, 'register', { email: user.email });

    return { user, tokens };
  }

  /**
   * Login user
   */
  async login(input: LoginInput): Promise<{ user: UserResponse; tokens: AuthTokens }> {
    const { email, password } = input;

    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.passwordHash);

    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const tokens = generateTokenPair({ userId: user.id, email: user.email });

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    // Log analytics event
    await this.logEvent(user.id, 'login', { email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      },
      tokens,
    };
  }

  /**
   * Logout user - revoke refresh token
   */
  async logout(userId: string, refreshToken: string): Promise<void> {
    const hashedToken = hashToken(refreshToken);

    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        token: hashedToken,
        revoked: false,
      },
      data: {
        revoked: true,
      },
    });

    // Clear from cache
    await cache.del(`refresh:${userId}`);

    // Log analytics event
    await this.logEvent(userId, 'logout');
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    if (!decoded) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Check if token exists and is not revoked
    const hashedToken = hashToken(refreshToken);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        userId: decoded.userId,
        token: hashedToken,
        revoked: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedError('Refresh token not found or revoked');
    }

    // Generate new access token
    const accessToken = generateAccessToken({
      userId: decoded.userId,
      email: decoded.email,
    });

    return {
      accessToken,
      refreshToken, // Return same refresh token
    };
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      // Don't reveal if user exists
      logger.info(`Password reset requested for non-existent email: ${email}`);
      return;
    }

    // Generate reset token
    const { token, hashedToken, expiresAt } = generatePasswordResetToken();

    // Store token
    await this.prisma.passwordResetToken.create({
      data: {
        email: user.email,
        token: hashedToken,
        expiresAt,
      },
    });

    // TODO: Send password reset email
    logger.info(`Password reset token for ${email}: ${token}`);

    // Log analytics event
    await this.logEvent(user.id, 'password_reset_request');
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashedToken = hashToken(token);

    // Find valid token
    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        token: hashedToken,
        used: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!resetToken) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    // Hash new password
    const passwordHash = await hashPassword(newPassword);

    // Update user password
    await this.prisma.user.update({
      where: { email: resetToken.email },
      data: { passwordHash },
    });

    // Mark token as used
    await this.prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { used: true },
    });

    // Revoke all refresh tokens for this user
    const user = await this.prisma.user.findUnique({
      where: { email: resetToken.email },
    });

    if (user) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: user.id },
        data: { revoked: true },
      });

      // Log analytics event
      await this.logEvent(user.id, 'password_reset_complete');
    }
  }

  /**
   * Verify email address
   */
  async verifyEmail(token: string): Promise<void> {
    const hashedToken = hashToken(token);

    // Find valid token
    const verificationToken = await this.prisma.emailVerificationToken.findFirst({
      where: {
        token: hashedToken,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verificationToken) {
      throw new BadRequestError('Invalid or expired verification token');
    }

    // Update user
    await this.prisma.user.update({
      where: { email: verificationToken.email },
      data: { emailVerified: true },
    });

    // Delete token
    await this.prisma.emailVerificationToken.delete({
      where: { id: verificationToken.id },
    });

    // Log analytics event
    const user = await this.prisma.user.findUnique({
      where: { email: verificationToken.email },
    });

    if (user) {
      await this.logEvent(user.id, 'email_verified');
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.emailVerified) {
      throw new BadRequestError('Email is already verified');
    }

    // Delete existing tokens
    await this.prisma.emailVerificationToken.deleteMany({
      where: { email: user.email },
    });

    // Generate new token
    const verificationToken = await this.createEmailVerificationToken(user.email);

    // TODO: Send verification email
    logger.info(`New verification token for ${email}: ${verificationToken}`);
  }

  /**
   * Store refresh token in database
   */
  private async storeRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const hashedToken = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: hashedToken,
        expiresAt,
      },
    });
  }

  /**
   * Create email verification token
   */
  private async createEmailVerificationToken(email: string): Promise<string> {
    const { token, hashedToken, expiresAt } = generateEmailVerificationToken();

    await this.prisma.emailVerificationToken.create({
      data: {
        email,
        token: hashedToken,
        expiresAt,
      },
    });

    return token;
  }

  /**
   * Log analytics event
   */
  private async logEvent(
    userId: string,
    eventType: string,
    eventData?: Record<string, unknown>
  ): Promise<void> {
    try {
      await this.prisma.analyticsEvent.create({
        data: {
          userId,
          eventType,
          eventData: (eventData || {}) as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      logger.error('Failed to log analytics event:', error);
    }
  }
}

export default new AuthService();
