import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ProductUrlsRepository } from './repositories/product-urls.repository';
import { ProductSnapshotsRepository } from './repositories/product-snapshots.repository';
import { MerchantSourcesRepository } from './repositories/merchant-sources.repository';
import { DatabaseModule } from '../../database/database.module';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    ProductUrlsRepository,
    ProductSnapshotsRepository,
    MerchantSourcesRepository,
  ],
  exports: [ProductsService, ProductSnapshotsRepository],
})
export class ProductsModule {}

