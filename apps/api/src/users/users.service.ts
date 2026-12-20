import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import type { User } from './user.js';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  private readonly users: User[] = [];

  create(input: { name: string; email: string; passwordHash: string }): User {
    const email = normalizeEmail(input.email);
    if (this.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    const user: User = {
      id: randomUUID(),
      name: input.name,
      email,
      passwordHash: input.passwordHash,
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  findByEmail(email: string): User | undefined {
    const normalized = normalizeEmail(email);
    return this.users.find((user) => user.email === normalized);
  }

  findById(id: string): User | undefined {
    return this.users.find((user) => user.id === id);
  }
}
