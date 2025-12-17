import { Controller, Get, Post, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { SupabaseJwtGuard, Public } from './guards/supabase-jwt.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { Profile } from './auth.service';
import { MeResponseDto } from './dto/me-response.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ApiResponseDto, ApiErrorDto } from '../common/dto/api-response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new user account',
    description: 'Creates a new user in Supabase Auth and returns a JWT token. Use this token in the Authorization header for protected endpoints.',
  })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async signUp(@Body() dto: SignUpDto): Promise<ApiResponseDto<AuthResponseDto>> {
    const result = await this.authService.signUp(
      dto.email,
      dto.password,
      dto.full_name,
    );
    return { data: result };
  }

  @Post('sign-in')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in with email and password',
    description: 'Authenticates a user and returns a JWT token. Use this token in the Authorization header for protected endpoints.',
  })
  @ApiResponse({
    status: 200,
    description: 'Sign in successful',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials', type: ApiErrorDto })
  async signIn(@Body() dto: SignInDto): Promise<ApiResponseDto<AuthResponseDto>> {
    const result = await this.authService.signIn(dto.email, dto.password);
    return { data: result };
  }

  @Get('me')
  @UseGuards(SupabaseJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    type: MeResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(@CurrentUser() user: Profile): Promise<ApiResponseDto<MeResponseDto>> {
    return {
      data: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    };
  }
}

