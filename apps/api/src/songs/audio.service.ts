import { Injectable } from '@nestjs/common';
import { InjectS3, type S3 } from 'nestjs-s3';
import { execFile } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';

import { AUDIO_QUALITIES } from '../common/consts';

const ffmpeg = promisify(execFile);

@Injectable()
export class AudioService {
  constructor(@InjectS3() private readonly s3: S3) {}

  async processAudio(
    key: string,
    name: string,
    quality: string,
  ): Promise<void> {
    const preset = AUDIO_QUALITIES.find((item) => item.name === quality);
    if (!preset) throw new Error(`Unsupported audio quality: ${quality}`);

    const dir = await mkdtemp(join(tmpdir(), 'astral-audio-'));
    const input = join(dir, 'original');
    const output = join(dir, 'converted.m4a');

    try {
      const { Body } = await this.s3.getObject({ Bucket: 'songs', Key: key });
      if (!(Body instanceof Readable)) {
        throw new Error('S3 did not return an audio stream');
      }

      await pipeline(Body, createWriteStream(input));

      await ffmpeg('ffmpeg', [
        '-nostdin',
        '-v',
        'error',
        '-i',
        input,
        '-vn',
        '-c:a',
        'aac',
        '-b:a',
        preset.bitrate,
        '-movflags',
        '+faststart',
        output,
      ]);

      await this.s3.putObject({
        Bucket: 'songs',
        Key: `${name}-${quality}.m4a`,
        Body: createReadStream(output),
        ContentLength: (await stat(output)).size,
        ContentType: 'audio/mp4',
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
