import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { User } from '../users/user.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  hashPassword(password: string): Promise<string> {
    return this.passwordHasher.hash(password);
  }

  /** The user, or `null` for a wrong email or password. */
  async validateCredentials(
    email: string,
    password: string,
  ): Promise<User | null> {
    const user = await this.users.findByEmail(email);
    // Always verify, even without a user, so timing does not reveal emails.
    const valid = await this.passwordHasher.verify(password, user?.passwordHash);
    return valid && user ? user : null;
  }
}
