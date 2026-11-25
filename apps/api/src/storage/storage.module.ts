import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { S3Module } from 'nestjs-s3';

@Module({
  imports: [
    S3Module.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        config: {
          region: 'local',
          endpoint: config.getOrThrow<string>('S3_ENDPOINT'),
          forcePathStyle: true,
          credentials: {
            accessKeyId: config.getOrThrow<string>('S3_ACCESS_TOKEN'),
            secretAccessKey: config.getOrThrow<string>('S3_SECRET_ACCESS_KEY'),
          },
        },
      }),
    }),
  ],
  exports: [S3Module],
})
export class StorageModule {}
