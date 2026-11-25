import { Test } from '@nestjs/testing';
import { getS3ConnectionToken } from 'nestjs-s3';

import { UploadService } from './upload.service';

describe('UploadService', () => {
  let service: UploadService;

  const mockS3 = { putObject: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockS3.putObject.mockResolvedValue({});

    const moduleRef = await Test.createTestingModule({
      providers: [
        UploadService,
        { provide: getS3ConnectionToken('default'), useValue: mockS3 },
      ],
    }).compile();

    service = moduleRef.get(UploadService);
  });

  it('uploads the Buffer directly to the requested bucket and key', async () => {
    const buffer = Buffer.from('image-bytes');

    await expect(
      service.uploadFile(buffer, 'avatar.webp', 'image/webp', 'avatars'),
    ).resolves.toBeUndefined();

    expect(mockS3.putObject).toHaveBeenCalledTimes(1);
    expect(mockS3.putObject).toHaveBeenCalledWith({
      Bucket: 'avatars',
      Key: 'avatar.webp',
      Body: buffer,
      ContentType: 'image/webp',
    });
  });

  it('waits for S3 to finish before completing the upload', async () => {
    let finishUpload!: () => void;
    mockS3.putObject.mockReturnValue(
      new Promise<void>((resolve) => {
        finishUpload = resolve;
      }),
    );
    const completed = jest.fn();
    const upload = service.uploadFile(
      Buffer.from('image-bytes'),
      'cover.png',
      'image/png',
      'covers',
    );
    void upload.then(completed);

    await Promise.resolve();
    expect(completed).not.toHaveBeenCalled();

    finishUpload();
    await upload;
    expect(completed).toHaveBeenCalledTimes(1);
  });

  it('rejects when S3 fails instead of reporting a successful upload', async () => {
    const error = new Error('S3 unavailable');
    mockS3.putObject.mockRejectedValue(error);

    await expect(
      service.uploadFile(
        Buffer.from('image-bytes'),
        'cover.png',
        'image/png',
        'covers',
      ),
    ).rejects.toBe(error);
  });
});
