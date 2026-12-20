import { CurrentUser, PasswordHasher, Public } from '@nestjs/authentication';
import { Body, Controller, Get, Header, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import type { User } from './user.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  @Public()
  @Post()
  @Header('Location', '/users/me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Sign up a new user' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid body' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Email already registered',
  })
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    const user = this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await this.passwordHasher.hash(dto.password),
    });
    return UserResponseDto.from(user, {
      self: '/users/me',
      login: '/auth/tokens',
    });
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the logged-in user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, invalid or expired token',
  })
  me(@CurrentUser() user: User): UserResponseDto {
    return UserResponseDto.from(user, { self: '/users/me' });
  }
}
