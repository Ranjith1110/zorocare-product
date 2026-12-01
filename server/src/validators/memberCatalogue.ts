import { HttpError } from '../utils/httpError.js';
import { id } from './memberPortal.js';

export const cataloguePermissions = {
    teleconsultation: [],
    'lab-tests': ['healthcheckups'],
    wellness: ['wellnessServices'],
    'care-programs': ['carePrograms'],
    dental: ['dental'],
    'eye-care': ['eye', 'optical'],
} as const;

export type CatalogueService = keyof typeof cataloguePermissions;

export function catalogueService(service: unknown): CatalogueService {
    if (typeof service !== 'string' || !Object.hasOwn(cataloguePermissions, service)) {
        throw new HttpError(400, 'Choose a valid service.');
    }
    return service as CatalogueService;
}

export function catalogueBookingInput(input: unknown) {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !['offeringId', 'slotId', 'dependentId', 'requestKey', 'expectedAmountMinor'].includes(key))) {
        throw new HttpError(400, 'Unexpected or invalid booking fields.');
    }
    const value = input as Record<string, unknown>;
    if (typeof value.expectedAmountMinor !== 'number' || !Number.isInteger(value.expectedAmountMinor) ||
        value.expectedAmountMinor < 0 || value.expectedAmountMinor > 2147483647) {
        throw new HttpError(400, 'Review the current quoted price before submitting.');
    }
    return {
        offeringId: id(value.offeringId), slotId: id(value.slotId),
        dependentId: value.dependentId === null ? null : id(value.dependentId),
        requestKey: id(value.requestKey), expectedAmountMinor: value.expectedAmountMinor,
    };
}

export type CatalogueBookingInput = ReturnType<typeof catalogueBookingInput>;
