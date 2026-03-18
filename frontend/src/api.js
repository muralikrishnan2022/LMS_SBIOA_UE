const BASE = process.env.REACT_APP_API_URL + '/api';

function getToken() {
  return localStorage.getItem('lib_token');
}

async function req(method, path, body) {

  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`
    },
  };

  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);

  const data = await res.json();

  if (!res.ok) throw new Error(data.error || 'Request failed');

  return data;
}

export const api = {

  /* =========================
     AUTH
  ========================= */

  login: (userId, password) =>
    req('POST', '/auth/login', { userId, password }),

  register: (user) =>
    req('POST', '/auth/register', user),

  getUsers: () =>
    req('GET', '/auth/users'),

  updateUser: (id, data) =>
    req('PUT', `/auth/users/${id}`, data),

  deleteUser: (id) =>
    req('DELETE', `/auth/users/${id}`),

  getMe: () =>
    req('GET', '/auth/me'),

  resetPassword: (id, newPassword) =>
    req('PUT', `/auth/reset-password/${id}`, { newPassword }),


  /* =========================
     BOOKS
  ========================= */

  getBooks: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return req('GET', `/books?${qs}`);
  },

  getBook: (id) =>
    req('GET', `/books/${id}`),

  addBook: (data) =>
    req('POST', '/books', data),

  updateBook: (id, data) =>
    req('PUT', `/books/${id}`, data),

  deleteBook: (id) =>
    req('DELETE', `/books/${id}`),

  getCategories: () =>
    req('GET', '/books/meta/categories'),

  addCategory: (data) =>
    req('POST', '/books/meta/categories', data),


  /* =========================
     ISSUES / BORROWING
  ========================= */

  issueBook: (data) =>
    req('POST', '/issues/issue', data),

  returnBook: (issueId) =>
    req('POST', `/issues/return/${issueId}`),

  getIssues: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return req('GET', `/issues?${qs}`);
  },

  getDashboard: () =>
    req('GET', '/issues/stats/dashboard'),

  /* =========================
     USER BORROW HISTORY
  ========================= */

  getUserHistory: (userId) =>
    req('GET', `/issues/user/${userId}/history`)

};

