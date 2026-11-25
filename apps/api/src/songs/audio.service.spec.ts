import type { S3 } from 'nestjs-s3';
import { execFile } from 'node:child_process';
import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';

import { AudioService } from './audio.service';

jest.mock('node:child_process', () => ({ execFile: jest.fn() }));

const mockExecFile = execFile as unknown as jest.MockedFunction<
  (
    command: string,
    args: string[],
    callback: (error: Error | null, stdout?: string, stderr?: string) => void,
  ) => ReturnType<typeof execFile>
>;

describe('AudioService', () => {
  const source = Buffer.from('original WAV');
  const converted = Buffer.from('converted audio');
  const scratchDirectories = new Set<string>();
  const storage = {
    getObject: jest.fn(),
    putObject: jest.fn(),
  };
  const service = new AudioService(storage as unknown as S3);

  beforeEach(() => {
    jest.resetAllMocks();
    storage.getObject.mockImplementation(async () => ({
      Body: Readable.from([source]),
    }));
    storage.putObject.mockImplementation(async ({ Body, ContentLength }) => {
      const chunks: Buffer[] = [];
      for await (const chunk of Body) chunks.push(chunk);
      expect(Buffer.concat(chunks)).toEqual(converted);
      expect(ContentLength).toBe(converted.length);
    });
    mockExecFile.mockImplementation((_command, args, callback) => {
      const input = args[args.indexOf('-i') + 1];
      const output = args[args.length - 1];
      scratchDirectories.add(dirname(output));

      void readFile(input)
        .then((contents) => {
          expect(contents).toEqual(source);
          return writeFile(output, converted);
        })
        .then(() => callback(null, '', ''), callback);

      return {} as ReturnType<typeof execFile>;
    });
  });

  afterEach(async () => {
    await Promise.all(
      [...scratchDirectories].map((dir) =>
        rm(dir, { recursive: true, force: true }),
      ),
    );
    scratchDirectories.clear();
  });

  it('isolates concurrent conversions and uploads both qualities directly', async () => {
    await Promise.all([
      service.processAudio('original-key', 'song-1', 'low'),
      service.processAudio('original-key', 'song-1', 'high'),
    ]);

    expect(scratchDirectories.size).toBe(2);
    expect(storage.getObject.mock.calls).toEqual([
      [{ Bucket: 'songs', Key: 'original-key' }],
      [{ Bucket: 'songs', Key: 'original-key' }],
    ]);
    expect(
      storage.putObject.mock.calls.map(([data]) => data.Key).sort(),
    ).toEqual(['song-1-high.m4a', 'song-1-low.m4a']);
    for (const dir of scratchDirectories) {
      await expect(stat(dir)).rejects.toMatchObject({ code: 'ENOENT' });
    }
  });

  it('rejects failed uploads, cleans up, and can download the original again', async () => {
    storage.putObject.mockRejectedValueOnce(new Error('S3 unavailable'));

    await expect(
      service.processAudio('original-key', 'song-1', 'low'),
    ).rejects.toThrow('S3 unavailable');
    for (const dir of scratchDirectories) {
      await expect(stat(dir)).rejects.toMatchObject({ code: 'ENOENT' });
    }

    await expect(
      service.processAudio('original-key', 'song-1', 'low'),
    ).resolves.toBeUndefined();
    expect(storage.getObject).toHaveBeenCalledTimes(2);
  });
});
