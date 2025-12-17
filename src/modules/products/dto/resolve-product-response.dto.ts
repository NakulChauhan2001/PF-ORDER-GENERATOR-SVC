import { ApiProperty } from '@nestjs/swagger';

export class ProductSnapshotDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  product_url_id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ nullable: true })
  image_url: string | null;

  @ApiProperty()
  price_cents: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  return_window_days: number;

  @ApiProperty()
  availability_status: string;

  @ApiProperty()
  snapshot_data: any;

  @ApiProperty()
  created_at: string;
}

export class QuoteDto {
  @ApiProperty()
  amount_cents: number;

  @ApiProperty()
  currency: string;
}

export class FeasibilityFlagsDto {
  @ApiProperty()
  available: boolean;

  @ApiProperty()
  deliverable: boolean;

  @ApiProperty()
  returnable: boolean;
}

export class ResolveProductResponseDto {
  @ApiProperty({ type: ProductSnapshotDto })
  productSnapshot: ProductSnapshotDto;

  @ApiProperty({ type: QuoteDto })
  quote: QuoteDto;

  @ApiProperty({ type: FeasibilityFlagsDto })
  feasibilityFlags: FeasibilityFlagsDto;
}

