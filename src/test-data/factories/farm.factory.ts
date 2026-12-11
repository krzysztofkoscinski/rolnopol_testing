import { faker } from '@faker-js/faker';
import type { NewAnimal, NewField, NewStaff } from '@api/clients/farm.client';

/** A subset of the keys returned by `GET /animals/types`. */
export const animalTypes = ['cow', 'pig', 'sheep', 'goat', 'chicken', 'duck', 'rabbit'] as const;

/** The random suffix keeps names unique, so an offer can be found among those of other users. */
export function buildField(overrides: Partial<NewField> = {}): NewField {
  return {
    name: `${faker.word.adjective({ length: { min: 3, max: 9 } })} ${faker.helpers.arrayElement(['Meadow', 'Field', 'Pasture', 'Orchard'])} ${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    area: faker.number.float({ min: 0.5, max: 50, fractionDigits: 2 }),
    ...overrides,
  };
}

export function buildStaff(overrides: Partial<NewStaff> = {}): NewStaff {
  return {
    name: faker.person.firstName(),
    surname: faker.person.lastName(),
    age: faker.number.int({ min: 18, max: 65 }),
    ...overrides,
  };
}

export function buildAnimal(overrides: Partial<NewAnimal> = {}): NewAnimal {
  return {
    type: faker.helpers.arrayElement(animalTypes),
    amount: faker.number.int({ min: 1, max: 20 }),
    ...overrides,
  };
}
