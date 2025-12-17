import { Injectable, BadRequestException } from '@nestjs/common';
import { ProductUrlsRepository } from './repositories/product-urls.repository';
import { ProductSnapshotsRepository } from './repositories/product-snapshots.repository';
import { MerchantSourcesRepository } from './repositories/merchant-sources.repository';
import { ResolveProductDto } from './dto/resolve-product.dto';
import { ResolveProductResponseDto } from './dto/resolve-product-response.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly productUrlsRepository: ProductUrlsRepository,
    private readonly productSnapshotsRepository: ProductSnapshotsRepository,
    private readonly merchantSourcesRepository: MerchantSourcesRepository,
  ) {}

  normalizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Remove query parameters and fragments for normalization
      return `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;
    } catch (error) {
      throw new BadRequestException(`Invalid URL: ${url}`);
    }
  }

  async detectMerchantSource(url: string): Promise<string | null> {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    // Try to match by base URL
    const merchants = ['amazon', 'flipkart', 'myntra', 'nykaa'];
    for (const merchant of merchants) {
      const source = await this.merchantSourcesRepository.findByName(merchant);
      if (source && hostname.includes(new URL(source.base_url).hostname)) {
        return source.id;
      }
    }

    return null;
  }

  async resolveProduct(
    dto: ResolveProductDto,
  ): Promise<ResolveProductResponseDto> {
    const normalizedUrl = this.normalizeUrl(dto.url);
    let productUrl = await this.productUrlsRepository.findByNormalizedUrl(
      normalizedUrl,
    );

    if (!productUrl) {
      const merchantSourceId = await this.detectMerchantSource(dto.url);
      productUrl = await this.productUrlsRepository.create({
        url: dto.url,
        normalized_url: normalizedUrl,
        merchant_source_id: merchantSourceId,
      });
    }

    // Check for existing snapshot or create a new one
    let snapshot =
      await this.productSnapshotsRepository.findByProductUrlId(productUrl.id);

    if (!snapshot) {
      // Create a stub snapshot (in production, this would fetch from merchant API)
      snapshot = await this.productSnapshotsRepository.create({
        product_url_id: productUrl.id,
        title: 'Product Title (Stub)',
        description: 'Product description (Stub - fetch from merchant API)',
        price_cents: 0, // Would be fetched from merchant
        return_window_days: 7,
        availability_status: 'unknown',
        snapshot_data: {
          url: dto.url,
          merchant_hint: dto.merchantHint,
        },
      });
    }

    // Calculate quote (stub - would integrate with pricing service)
    const quoteAmountCents = snapshot.price_cents || 0;

    // Feasibility flags (stub)
    const feasibilityFlags = {
      available: snapshot.availability_status === 'in_stock',
      deliverable: true, // Would check delivery feasibility
      returnable: true,
    };

    return {
      productSnapshot: {
        id: snapshot.id,
        product_url_id: snapshot.product_url_id,
        title: snapshot.title,
        description: snapshot.description,
        image_url: snapshot.image_url,
        price_cents: snapshot.price_cents,
        currency: snapshot.currency,
        return_window_days: snapshot.return_window_days,
        availability_status: snapshot.availability_status,
        snapshot_data: snapshot.snapshot_data,
        created_at: snapshot.created_at,
      },
      quote: {
        amount_cents: quoteAmountCents,
        currency: snapshot.currency,
      },
      feasibilityFlags,
    };
  }

  async getSnapshotById(id: string) {
    const snapshot = await this.productSnapshotsRepository.findById(id);
    if (!snapshot) {
      throw new BadRequestException(`Product snapshot not found: ${id}`);
    }
    return snapshot;
  }
}

