import type { User } from '../user.js';

export class UserLinksDto {
  self: string;
  login?: string;
}

export class UserResponseDto {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  _links: UserLinksDto;

  static from(user: User, links: UserLinksDto): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      _links: links,
    };
  }
}
