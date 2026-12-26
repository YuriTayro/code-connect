import { Buffer } from 'node:buffer';
import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

const MIN_SECRET_BYTES = 32;

@Module({
  imports: [
    UsersModule,
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret || Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
          throw new Error(
            `JWT_SECRET must be set to at least ${MIN_SECRET_BYTES} bytes (try: openssl rand -base64 32)`,
          );
        }
        return {
          accessToken: {
            key: secret,
            issuer: 'code-connect-api',
            audience: 'code-connect-web',
            ttl: '15m',
          },
          // Refresh tokens live in memory: they are lost on restart, and there
          // are no refresh or revoke endpoints yet. Without this the package
          // refuses to boot in production.
          allowInMemoryStorage: true,
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth],
})
export class AuthModule {}
