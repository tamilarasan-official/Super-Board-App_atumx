/**
 * AWS Configuration
 * S3 setup for file storage
 */

import AWS from 'aws-sdk';
import { config } from './index';
import { logger } from '../utils/logger';

// Configure AWS
AWS.config.update({
  accessKeyId: config.aws.accessKeyId,
  secretAccessKey: config.aws.secretAccessKey,
  region: config.aws.region,
});

// S3 client instance
export const s3 = new AWS.S3({
  signatureVersion: 'v4',
});

// Upload parameters interface
export interface UploadParams {
  key: string;
  body: Buffer | string;
  contentType: string;
  isPublic?: boolean;
}

// Upload result interface
export interface UploadResult {
  url: string;
  key: string;
  bucket: string;
}

/**
 * Upload file to S3
 */
export const uploadToS3 = async (params: UploadParams): Promise<UploadResult> => {
  const { key, body, contentType, isPublic = false } = params;

  const uploadParams: AWS.S3.PutObjectRequest = {
    Bucket: config.aws.s3Bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    ACL: isPublic ? 'public-read' : 'private',
  };

  try {
    const result = await s3.upload(uploadParams).promise();
    logger.info(`File uploaded to S3: ${key}`);

    return {
      url: result.Location,
      key: result.Key,
      bucket: result.Bucket,
    };
  } catch (error) {
    logger.error('S3 upload error:', error);
    throw error;
  }
};

/**
 * Delete file from S3
 */
export const deleteFromS3 = async (key: string): Promise<void> => {
  const deleteParams: AWS.S3.DeleteObjectRequest = {
    Bucket: config.aws.s3Bucket,
    Key: key,
  };

  try {
    await s3.deleteObject(deleteParams).promise();
    logger.info(`File deleted from S3: ${key}`);
  } catch (error) {
    logger.error('S3 delete error:', error);
    throw error;
  }
};

/**
 * Get signed URL for private file access
 */
export const getSignedUrl = (key: string, expiresInSeconds: number = 3600): string => {
  const params = {
    Bucket: config.aws.s3Bucket,
    Key: key,
    Expires: expiresInSeconds,
  };

  return s3.getSignedUrl('getObject', params);
};

/**
 * Get signed URL for uploading
 */
export const getUploadSignedUrl = (
  key: string,
  contentType: string,
  expiresInSeconds: number = 300
): string => {
  const params = {
    Bucket: config.aws.s3Bucket,
    Key: key,
    ContentType: contentType,
    Expires: expiresInSeconds,
  };

  return s3.getSignedUrl('putObject', params);
};

/**
 * Check if file exists in S3
 */
export const fileExists = async (key: string): Promise<boolean> => {
  try {
    await s3.headObject({
      Bucket: config.aws.s3Bucket,
      Key: key,
    }).promise();
    return true;
  } catch (error) {
    return false;
  }
};

/**
 * List files in a prefix/folder
 */
export const listFiles = async (prefix: string): Promise<string[]> => {
  try {
    const result = await s3.listObjectsV2({
      Bucket: config.aws.s3Bucket,
      Prefix: prefix,
    }).promise();

    return result.Contents?.map((item) => item.Key || '') || [];
  } catch (error) {
    logger.error('S3 list files error:', error);
    throw error;
  }
};

/**
 * Generate unique file key
 */
export const generateFileKey = (
  userId: string,
  folder: string,
  fileName: string
): string => {
  const timestamp = Date.now();
  const extension = fileName.split('.').pop();
  return `${folder}/${userId}/${timestamp}-${fileName}`;
};

export default {
  s3,
  uploadToS3,
  deleteFromS3,
  getSignedUrl,
  getUploadSignedUrl,
  fileExists,
  listFiles,
  generateFileKey,
};
