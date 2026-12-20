import { PasswordHasher } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let users: UsersService;
  let hasher: PasswordHasher;
  let service: AuthService;

  beforeEach(async () => {
    users = new UsersService();
    hasher = new PasswordHasher({ logN: 10 });
    service = new AuthService(users, hasher);
    users.create({
      name: 'Ana',
      email: 'ana@x.com',
      passwordHash: await service.hashPassword('correct-horse'),
    });
  });

  it('returns the user for a correct password', async () => {
    const user = await service.validateCredentials(' Ana@X.com ', 'correct-horse');

    expect(user?.email).toBe('ana@x.com');
  });

  it('returns null for a wrong password', async () => {
    await expect(
      service.validateCredentials('ana@x.com', 'wrong-password'),
    ).resolves.toBeNull();
  });

  it('returns null for an unknown email', async () => {
    await expect(
      service.validateCredentials('nobody@x.com', 'correct-horse'),
    ).resolves.toBeNull();
  });

  it('still runs the hash check for an unknown email', async () => {
    const verify = vi.spyOn(hasher, 'verify');

    await service.validateCredentials('nobody@x.com', 'correct-horse');

    expect(verify).toHaveBeenCalledWith('correct-horse', undefined);
  });
});
