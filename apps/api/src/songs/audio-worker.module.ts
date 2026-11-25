import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { StorageModule } from '../storage/storage.module';
import { AudioProcessor } from './audio.processor';
import { AudioService } from './audio.service';

@Module({
  imports: [StorageModule, BullModule.registerQueue({ name: 'audio' })],
  providers: [AudioProcessor, AudioService],
})
export class AudioWorkerModule {}
