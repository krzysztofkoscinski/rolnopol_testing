import { BaseApiClient } from '../base-api-client';
import {
  animalListResponseSchema,
  animalResponseSchema,
  assignmentResponseSchema,
  fieldListResponseSchema,
  fieldResponseSchema,
  staffResponseSchema,
} from '../schemas/farm.schema';

export interface NewField {
  name: string;
  area: number;
  district?: string | null;
}

export interface NewStaff {
  name: string;
  surname: string;
  age: number;
}

export interface NewAnimal {
  type: string;
  amount: number;
  /** Field the animals are placed on. Placed animals count as assigned. */
  fieldId?: number;
}

/** Fields, staff, animals and staff-to-field assignments of the logged-in user. */
export class FarmClient extends BaseApiClient {
  createField(field: NewField) {
    return this.send('POST', 'fields', fieldResponseSchema, field);
  }

  listFields() {
    return this.send('GET', 'fields', fieldListResponseSchema);
  }

  updateField(id: number, field: NewField) {
    return this.send('PUT', `fields/${id}`, fieldResponseSchema, field);
  }

  createStaff(staff: NewStaff) {
    return this.send('POST', 'staff', staffResponseSchema, staff);
  }

  createAnimal(animal: NewAnimal) {
    return this.send('POST', 'animals', animalResponseSchema, animal);
  }

  listAnimals() {
    return this.send('GET', 'animals', animalListResponseSchema);
  }

  assignStaffToField(staffId: number, fieldId: number) {
    return this.send('POST', 'fields/assign', assignmentResponseSchema, { staffId, fieldId });
  }
}
