import { Injectable } from '@nestjs/common';
import { InjectS3, type S3 } from 'nestjs-s3';

@Injectable()
export class UploadService {
  constructor(@InjectS3() private readonly s3: S3) {}
  /**
   * Upload a file to the queue
   * @param source The file source as a Buffer or string
   * @param filename The file name
   * @param mimetype The file mimetype
   * @param bucket The S3 bucket name
   * @returns {Promise<void>}
   */
  async uploadFile(
    source: Buffer,
    filename: string,
    mimetype: string,
    bucket: string,
  ): Promise<void> {
    await this.s3.putObject({
      Bucket: bucket,
      Key: filename,
      Body: source,
      ContentType: mimetype,
    });
  }
}
