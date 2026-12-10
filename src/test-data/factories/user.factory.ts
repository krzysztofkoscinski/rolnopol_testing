import { faker } from '@faker-js/faker';

export interface UserData {
  email: string;
  password: string;
  displayedName: string;
}

/** Builds a unique, valid user. The random suffix keeps emails unique across parallel workers. */
export function buildUser(overrides: Partial<UserData> = {}): UserData {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const login = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
  const suffix = faker.string.alphanumeric({ length: 8, casing: 'lower' });

  return {
    email: `${login}.${suffix}@example.com`,
    password: faker.internet.password({ length: 12 }),
    // The API accepts 3–20 characters
    displayedName: `${firstName} ${lastName}`.slice(0, 20).trim(),
    ...overrides,
  };
}
