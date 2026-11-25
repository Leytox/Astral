import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { AudioService } from './audio.service';

@Processor('audio')
export class AudioProcessor extends WorkerHost {
  constructor(private readonly audioService: AudioService) {
    super();
  }

  async process(
    job: Job<{ key: string; name: string; quality: string }>,
  ): Promise<void> {
    const { key, name, quality } = job.data;
    await this.audioService.processAudio(key, name, quality);
  }
}
