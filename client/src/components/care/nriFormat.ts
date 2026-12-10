export const price = (currency: string | null, amount: string | null) => amount == null ? '—' : (currency ?? '') + ' ' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = (amount: string | null) => amount == null ? '—' : '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
