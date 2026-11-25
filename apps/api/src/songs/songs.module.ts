import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { SseService } from '../events/sse.service';
import { PresignService } from '../upload/presign.service';
import { UploadModule } from '../upload/upload.module';
import { SongsController } from './songs.controller';
import { SongsService } from './songs.service';

@Module({
  imports: [
    UploadModule,
    BullModule.registerQueue({
      name: 'audio',
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true,
        removeOnFail: 200,
      },
    }),
    AuthModule,
  ],
  controllers: [SongsController],
  providers: [SongsService, SseService, PresignService],
  exports: [SongsService],
})
export class SongsModule {}
