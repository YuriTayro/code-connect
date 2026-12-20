import { ConflictException } from '@nestjs/common';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    service = new UsersService();
  });

  it('creates a user with a uuid id, createdAt and the normalized email', () => {
    const user = service.create({
      name: 'Ana',
      email: '  Ana@X.com ',
      passwordHash: 'hash',
    });

    expect(user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(user.email).toBe('ana@x.com');
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it('findByEmail ignores case and surrounding spaces', () => {
    const created = service.create({
      name: 'Ana',
      email: 'Ana@X.com',
      passwordHash: 'hash',
    });

    expect(service.findByEmail(' ana@x.com ')).toEqual(created);
  });

  it('rejects a duplicated email regardless of case with ConflictException', () => {
    service.create({ name: 'Ana', email: 'ana@x.com', passwordHash: 'hash' });

    expect(() =>
      service.create({ name: 'Outra', email: 'ANA@x.com ', passwordHash: 'h' }),
    ).toThrow(ConflictException);
  });

  it('findById returns undefined for an unknown id', () => {
    expect(service.findById('nope')).toBeUndefined();
  });
});
