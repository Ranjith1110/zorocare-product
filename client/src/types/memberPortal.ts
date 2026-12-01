export type Relationship = 'child' | 'spouse' | 'parent' | 'other';
export type Gender = 'female' | 'male' | 'nonbinary' | 'self_described' | 'prefer_not_to_say';
export type CollectionWindow = 'morning' | 'afternoon' | 'evening';

export interface DependentInput {
    fullName: string;
    relationship: Relationship;
    birthDate: string;
    gender: Gender;
    contact: string;
    guardianAttested: boolean;
}

export interface Dependent extends Omit<DependentInput, 'contact'> {
    id: string;
    contact: string | null;
    canBook: boolean;
}

export interface LabRequestInput {
    dependentId: string | null;
    preferredDate: string;
    preferredWindow: CollectionWindow;
    collectionAddress: string;
    requestKey: string;
}

export interface ServiceRequest {
    reference: string;
    dependentId: string | null;
    service: string;
    mode: 'home-collection' | 'catalogue';
    status: 'pending_confirmation' | 'confirmed' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'failed';
    paymentStatus: 'not_requested' | 'pending' | 'paid' | 'failed' | 'refunded';
    createdAt: string;
    collectionAddress: string | null;
    preferredDate: string | null;
    preferredWindow: CollectionWindow | null;
    scheduledAt: string | null;
    offeringTitle: string | null;
    provider: string | null;
    location: string | null;
    amountMinor: number | null;
    currency: 'INR' | null;
}

export interface ServiceHistory {
    items: Omit<ServiceRequest, 'collectionAddress'>[];
    nextOffset: number | null;
}

export interface MemberOffering {
    id: string;
    service: string;
    optionLabel: string;
    title: string;
    description: string;
    provider: string;
    location: string;
    amountMinor: number;
    currency: 'INR';
    bookingPolicy: 'request_only' | 'payment_required';
}

export interface OfferingSlot { id: string; startsAt: string }

export interface CatalogueBookingInput {
    offeringId: string;
    slotId: string;
    dependentId: string | null;
    expectedAmountMinor: number;
    requestKey: string;
}
