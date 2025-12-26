/**
 * Firmware Service
 * Business logic for firmware version management
 */

import { getPrismaClient } from '../../config/database';
import { cache } from '../../config/redis';
import { uploadToS3, getSignedUrl } from '../../config/aws';
import { logger } from '../../utils/logger';
import { NotFoundError, BadRequestError } from '../../middleware/error.middleware';
import crypto from 'crypto';

interface CreateFirmwareInput {
  version: string;
  releaseNotes?: string;
  isStable?: boolean;
}

class FirmwareService {
  private prisma = getPrismaClient();
  private readonly CACHE_TTL = 3600; // 1 hour

  /**
   * Get latest firmware version
   */
  async getLatestVersion(stableOnly: boolean = true) {
    const cacheKey = `firmware:latest:${stableOnly ? 'stable' : 'all'}`;

    // Check cache
    const cached = await cache.get(cacheKey);
    if (cached) return cached;

    const firmware = await this.prisma.firmwareVersion.findFirst({
      where: stableOnly ? { isStable: true } : {},
      orderBy: { releasedAt: 'desc' },
    });

    if (!firmware) {
      throw new NotFoundError('No firmware versions available');
    }

    // Cache result
    await cache.set(cacheKey, firmware, this.CACHE_TTL);

    return firmware;
  }

  /**
   * Get all firmware versions
   */
  async getAllVersions() {
    return this.prisma.firmwareVersion.findMany({
      orderBy: { releasedAt: 'desc' },
    });
  }

  /**
   * Get specific firmware version
   */
  async getVersion(version: string) {
    const firmware = await this.prisma.firmwareVersion.findUnique({
      where: { version },
    });

    if (!firmware) {
      throw new NotFoundError('Firmware version not found');
    }

    return firmware;
  }

  /**
   * Check if update is available
   */
  async checkForUpdate(currentVersion: string): Promise<{
    updateAvailable: boolean;
    latestVersion?: string;
    releaseNotes?: string;
    downloadUrl?: string;
  }> {
    try {
      const latest = await this.getLatestVersion(true);

      if (this.compareVersions(latest.version, currentVersion) > 0) {
        // Generate signed download URL
        const downloadUrl = await this.getDownloadUrl(latest.version);

        return {
          updateAvailable: true,
          latestVersion: latest.version,
          releaseNotes: latest.releaseNotes || undefined,
          downloadUrl,
        };
      }

      return { updateAvailable: false };
    } catch (error) {
      logger.error('Error checking for firmware update:', error);
      return { updateAvailable: false };
    }
  }

  /**
   * Get download URL for firmware
   */
  async getDownloadUrl(version: string): Promise<string> {
    const firmware = await this.getVersion(version);

    // If URL is S3, generate signed URL
    if (firmware.downloadUrl.includes('s3')) {
      const key = firmware.downloadUrl.split('/').slice(-2).join('/');
      return getSignedUrl(key, 3600); // 1 hour expiry
    }

    return firmware.downloadUrl;
  }

  /**
   * Upload new firmware version (admin only)
   */
  async uploadFirmware(
    input: CreateFirmwareInput,
    file: Express.Multer.File
  ) {
    // Check if version already exists
    const existing = await this.prisma.firmwareVersion.findUnique({
      where: { version: input.version },
    });

    if (existing) {
      throw new BadRequestError('Firmware version already exists');
    }

    // Calculate checksum
    const checksum = crypto
      .createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    // Upload to S3
    const key = `firmware/${input.version}/firmware.bin`;
    const uploadResult = await uploadToS3({
      key,
      body: file.buffer,
      contentType: 'application/octet-stream',
      isPublic: false,
    });

    // Create database record
    const firmware = await this.prisma.firmwareVersion.create({
      data: {
        version: input.version,
        downloadUrl: uploadResult.url,
        releaseNotes: input.releaseNotes,
        isStable: input.isStable ?? true,
        fileSize: file.size,
        checksum,
      },
    });

    // Invalidate cache
    await cache.delPattern('firmware:*');

    logger.info(`Firmware version ${input.version} uploaded`);
    return firmware;
  }

  /**
   * Compare semantic versions
   * Returns: 1 if v1 > v2, -1 if v1 < v2, 0 if equal
   */
  private compareVersions(v1: string, v2: string): number {
    const parts1 = v1.split('.').map(Number);
    const parts2 = v2.split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const p1 = parts1[i] || 0;
      const p2 = parts2[i] || 0;

      if (p1 > p2) return 1;
      if (p1 < p2) return -1;
    }

    return 0;
  }
}

export default new FirmwareService();
