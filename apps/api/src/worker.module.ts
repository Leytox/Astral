import { Module } from '@nestjs/common';

import { CustomConfigModule } from './config/config.module';
import { EmailWorkerModule } from './email/email-worker.module';
import { QueuesModule } from './queues/queues.module';
import { AudioWorkerModule } from './songs/audio-worker.module';

@Module({
  imports: [
    CustomConfigModule,
    QueuesModule,
    EmailWorkerModule,
    AudioWorkerModule,
  ],
})
export class WorkerModule {}
