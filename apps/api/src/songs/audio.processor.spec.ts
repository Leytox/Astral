import { Test } from '@nestjs/testing';

import { AudioProcessor } from './audio.processor';
import { AudioService } from './audio.service';

describe('AudioProcessor', () => {
  let processor: AudioProcessor;

  const mockAudioService = { processAudio: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AudioProcessor,
        { provide: AudioService, useValue: mockAudioService },
      ],
    }).compile();

    processor = moduleRef.get(AudioProcessor);
  });

  it('delegates to audioService.processAudio with the job data', async () => {
    mockAudioService.processAudio.mockResolvedValue(undefined);
    const job = {
      data: { key: 'source-key', name: 'song-1', quality: 'high' },
    };

    await processor.process(job as any);

    expect(mockAudioService.processAudio).toHaveBeenCalledWith(
      'source-key',
      'song-1',
      'high',
    );
    expect(mockAudioService.processAudio).toHaveBeenCalledTimes(1);
  });

  it('lets BullMQ retry when processAudio fails', async () => {
    mockAudioService.processAudio.mockRejectedValue(new Error('boom'));
    const job = { data: { key: 'song-1', name: 'song-1', quality: 'medium' } };

    await expect(processor.process(job as any)).rejects.toThrow('boom');
  });
});
