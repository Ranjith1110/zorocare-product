import { api } from '../lib/api';
import type { CatalogueBookingInput, MemberOffering, OfferingSlot, Dependent, DependentInput, LabRequestInput, ServiceHistory, ServiceRequest } from '../types/memberPortal';

interface MemberResponse<T> { success: true; data: T }

export async function getMemberCapabilities(signal: AbortSignal) {
    return (await api<MemberResponse<{ homeLabRequests: boolean }>>('/api/member/capabilities', { signal })).data;
}

export async function getDependents(signal: AbortSignal) {
    return (await api<MemberResponse<Dependent[]>>('/api/member/dependents', { signal })).data;
}

export async function saveDependent(body: DependentInput, id?: string) {
    const path = '/api/member/dependents' + (id ? '/' + id : '');
    return (await api<MemberResponse<Dependent>>(path, { method: id ? 'PUT' : 'POST', body })).data;
}

export async function requestHomeCollection(body: LabRequestInput) {
    return (await api<MemberResponse<ServiceRequest>>('/api/member/lab-requests', { method: 'POST', body })).data;
}

export async function getMemberHistory(query: string, signal: AbortSignal) {
    const filters = Object.fromEntries(new URLSearchParams(query));
    const response = filters.q
        ? await api<MemberResponse<ServiceHistory>>('/api/member/history/search', { method: 'POST', body: filters, signal })
        : await api<MemberResponse<ServiceHistory>>('/api/member/history', { query: filters, signal });
    return response.data;
}

export async function getServiceRequest(reference: string, signal: AbortSignal) {
    return (await api<MemberResponse<ServiceRequest>>('/api/member/history/' + reference, { signal })).data;
}

export async function getReportAvailability(beneficiary: string, signal: AbortSignal) {
    return (await api<MemberResponse<{ availability: 'unavailable' }>>('/api/member/reports', {
        query: { beneficiary }, signal,
    })).data;
}

export async function getMemberOfferings(service: string, signal: AbortSignal) {
    return (await api<MemberResponse<MemberOffering[]>>('/api/member/offerings', { query: { service }, signal })).data;
}

export async function getOfferingSlots(offeringId: string, signal: AbortSignal) {
    return (await api<MemberResponse<OfferingSlot[]>>('/api/member/offerings/' + offeringId + '/slots', { signal })).data;
}

export async function requestCatalogueBooking(body: CatalogueBookingInput) {
    return (await api<MemberResponse<ServiceRequest>>('/api/member/catalogue-requests', { method: 'POST', body })).data;
}

export async function getHistorySummary(beneficiary: string, signal: AbortSignal) {
    return (await api<MemberResponse<Partial<Record<ServiceRequest['status'], number>>>>('/api/member/history/summary', {
        query: { beneficiary }, signal,
    })).data;
}
