import { ConflictException } from '@nestjs/common';
import { createTestDatabase, truncateUsers } from '../../test/database.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const db = createTestDatabase();
  let service: UsersService;

  beforeEach(async () => {
    await truncateUsers(db);
    service = new UsersService(db);
  });

  afterAll(async () => {
    await db.$client.end();
  });

  it('creates a user with a uuid id, createdAt and the normalized email', async () => {
    const user = await service.create({
      name: 'Ana',
      email: '  Ana@X.com ',
      passwordHash: 'hash',
    });

    expect(user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(user.email).toBe('ana@x.com');
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it('findByEmail ignores case and surrounding spaces', async () => {
    const created = await service.create({
      name: 'Ana',
      email: 'Ana@X.com',
      passwordHash: 'hash',
    });

    await expect(service.findByEmail(' ana@x.com ')).resolves.toEqual(created);
  });

  it('rejects a duplicated email regardless of case with ConflictException', async () => {
    await service.create({
      name: 'Ana',
      email: 'ana@x.com',
      passwordHash: 'hash',
    });

    await expect(
      service.create({ name: 'Outra', email: 'ANA@x.com ', passwordHash: 'h' }),
    ).rejects.toThrow(ConflictException);
  });

  it('findById returns undefined for an unknown id', async () => {
    await expect(
      service.findById('00000000-0000-0000-0000-000000000000'),
    ).resolves.toBeUndefined();
  });

  it('findById returns undefined for a non-uuid id', async () => {
    await expect(service.findById('nope')).resolves.toBeUndefined();
  });

  it('persists a user across service instances', async () => {
    const created = await service.create({
      name: 'Ana',
      email: 'ana@x.com',
      passwordHash: 'hash',
    });
    const otherDb = createTestDatabase();

    await expect(
      new UsersService(otherDb).findById(created.id),
    ).resolves.toEqual(created);
    await otherDb.$client.end();
  });

  it('rejects concurrent signups with the same email', async () => {
    const input = { name: 'Ana', email: 'ana@x.com', passwordHash: 'hash' };

    const results = await Promise.allSettled([
      service.create(input),
      service.create(input),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(ConflictException);
  });
});
