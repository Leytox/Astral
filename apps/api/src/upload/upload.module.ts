import { Module } from '@nestjs/common';

import { StorageModule } from '../storage/storage.module';
import { PresignService } from './presign.service';
import { UploadService } from './upload.service';

@Module({
  imports: [StorageModule],
  providers: [UploadService, PresignService],
  exports: [UploadService, PresignService],
})
export class UploadModule {}
