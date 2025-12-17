import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { SupabaseJwtGuard } from '../../auth/guards/supabase-jwt.guard';
import { ResolveProductDto } from './dto/resolve-product.dto';
import { ResolveProductResponseDto } from './dto/resolve-product-response.dto';
import { ApiResponseDto } from '../../common/dto/api-response.dto';
import { ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Products')
@Controller('products')
@UseGuards(SupabaseJwtGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post('resolve')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Resolve product URL and create/get snapshot' })
  @ApiResponse({
    status: 200,
    description: 'Product resolved successfully',
    type: ResolveProductResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async resolve(
    @Body() dto: ResolveProductDto,
  ): Promise<ApiResponseDto<ResolveProductResponseDto>> {
    const result = await this.productsService.resolveProduct(dto);
    return { data: result };
  }

  @Get('snapshots/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get product snapshot by ID' })
  @ApiParam({ name: 'id', description: 'Product snapshot ID' })
  @ApiResponse({
    status: 200,
    description: 'Product snapshot retrieved successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSnapshot(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<any>> {
    const snapshot = await this.productsService.getSnapshotById(id);
    return { data: snapshot };
  }
}

