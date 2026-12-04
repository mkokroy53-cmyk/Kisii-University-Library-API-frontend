const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export type Member = {
  id: number; registrationNumber: string; fullName: string; email: string;
  phone: string | null; memberType: string; role: 'admin' | 'member';
  status: 'active' | 'inactive'; createdAt: string;
};
export type Book = {
  id: number; title: string; isbn: string; description: string | null;
  authorIds: number[]; categoryId: number; totalCopies: number;
  availableCopies: number; publishedYear: number | null; createdAt: string;
};
export type Category = { id: number; name: string; description: string | null };
export type Author = { id: number; name: string; biography: string | null };
export type Loan = { id: number; bookId: number; memberId: number; borrowedAt: string; dueAt: string; returnedAt: string | null; status: string };
export type Reservation = { id: number; bookId: number; memberId: number; status: string; queuePosition: number; createdAt: string };
export type Fine = { id: number; loanId: number; memberId: number; amount: string; currency: string; reason: string; status: string; paidAt: string | null };

async function request<T>(path: string, token?: string | null, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || error?.detail || `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  health: () => request<{ status: string }>('/health'),
  login: (registrationNumber: string, password: string) => request<{ accessToken: string; tokenType: string; expiresIn: number }>('/auth/login', null, json('POST', { registrationNumber, password })),
  register: (payload: { registrationNumber: string; fullName: string; email: string; phone: string; memberType: string; password: string }) => request<Member>('/members', null, json('POST', payload)),
  me: (token: string) => request<Member>('/auth/me', token),
  books: async () => {
    const pageSize = 100;
    const books: Book[] = [];
    for (let page = 1; ; page += 1) {
      const results = await request<Book[]>(`/books?page=${page}&pageSize=${pageSize}`);
      books.push(...results);
      if (results.length < pageSize) return books;
    }
  },
  categories: () => request<Category[]>('/categories'),
  authors: () => request<Author[]>('/authors'),
  loans: (token: string) => request<Loan[]>('/loans', token),
  reservations: (token: string) => request<Reservation[]>('/reservations', token),
  fines: (token: string) => request<Fine[]>('/fines', token),
  members: (token: string) => request<Member[]>('/members', token),
  createLoan: (token: string, bookId: number, memberId: number) => request<Loan>('/loans', token, json('POST', { bookId, memberId })),
  returnLoan: (token: string, loanId: number) => request<Loan>(`/loans/${loanId}/return`, token, json('POST')),
  renewLoan: (token: string, loanId: number) => request<Loan>(`/loans/${loanId}/renew`, token, json('POST')),
  reserve: (token: string, bookId: number, memberId: number) => request<Reservation>('/reservations', token, json('POST', { bookId, memberId })),
  cancelReservation: (token: string, id: number) => request<void>(`/reservations/${id}`, token, json('DELETE')),
  createBook: (token: string, payload: { title: string; isbn: string; description: string; authorIds: number[]; categoryId: number; totalCopies: number; publishedYear: number | null }) => request<Book>('/books', token, json('POST', payload)),
  createCategory: (token: string, name: string, description: string) => request<Category>('/categories', token, json('POST', { name, description })),
  createAuthor: (token: string, name: string, biography: string) => request<Author>('/authors', token, json('POST', { name, biography })),
  deactivateMember: (token: string, id: number) => request<void>(`/members/${id}`, token, json('DELETE')),
  createFine: (token: string, payload: { loanId: number; memberId: number; amount: number; currency: string; reason: string }) => request<Fine>('/fines', token, json('POST', payload)),
};
