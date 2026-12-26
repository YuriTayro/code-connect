import { PasswordHasher } from '@nestjs/authentication';
import { createTestDatabase, truncateUsers } from '../../test/database.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const db = createTestDatabase();
  let users: UsersService;
  let hasher: PasswordHasher;
  let service: AuthService;

  beforeEach(async () => {
    await truncateUsers(db);
    users = new UsersService(db);
    hasher = new PasswordHasher({ logN: 10 });
    service = new AuthService(users, hasher);
    await users.create({
      name: 'Ana',
      email: 'ana@x.com',
      passwordHash: await service.hashPassword('correct-horse'),
    });
  });

  afterAll(async () => {
    await db.$client.end();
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
