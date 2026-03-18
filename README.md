# 📚 LibraryOS — Library Management System

A full-stack library management system built with **Node.js + Express + SQLite** (backend) and **React** (frontend). Designed to handle libraries of 25,000+ books.

---

## 🚀 Quick Start

### Prerequisites
- Node.js v16 or higher ([download](https://nodejs.org))
- npm (included with Node.js)

### 1. Install Dependencies

**Option A — Use the setup script (Mac/Linux):**
```bash
chmod +x setup.sh
./setup.sh
```

**Option B — Manual install:**
```bash
# Install backend
cd backend
npm install

# Install frontend (new terminal)
cd frontend
npm install
```

### 2. Start the Application

Open **two terminal windows**:

**Terminal 1 — Backend (API server):**
```bash
cd backend
npm start
# Runs on http://localhost:5000
```

**Terminal 2 — Frontend (React app):**
```bash
cd frontend
npm start
# Opens http://localhost:3000 in your browser
```

---

## 🔑 Default Login Credentials

| Role   | Email                    | Password     |
|--------|--------------------------|--------------|
| Admin  | admin@library.com        | Admin@123    |
| Member | member@library.com       | Member@123   |

---

## 📂 Project Structure

```
library-app/
├── backend/
│   ├── server.js          # Express app entry point
│   ├── db.js              # SQLite setup, schema & seed data
│   ├── middleware.js       # JWT auth & role guards
│   └── routes/
│       ├── auth.js        # Login, register, user CRUD
│       ├── books.js       # Book CRUD + categories
│       └── issues.js      # Issue, return, dashboard stats
│
└── frontend/
    └── src/
        ├── App.js          # Main layout + routing
        ├── api.js          # All API calls
        ├── index.css       # Global styles
        ├── context/
        │   └── AuthContext.js
        ├── components/
        │   └── UI.js       # Toast, Modal, Pagination, etc.
        └── pages/
            ├── LoginPage.js
            ├── DashboardPage.js
            ├── BooksPage.js
            ├── IssuesPage.js
            ├── CategoriesPage.js
            └── UsersPage.js
```

---

## ✨ Features

### 🔐 User Authentication & Role-Based Access
- JWT-based login with 8-hour token expiry
- Two roles: **Admin** and **Member**
- Admins can: manage books, issue/return books, manage users, add categories
- Members can: browse catalog, view their own issued books

### 📚 Book Management
- Add, edit, delete books
- Unique auto-generated Book IDs per category (e.g. `SCI-0042`, `CSC-0005`)
- Track total copies vs. available copies
- Search by title, author, Book ID, or ISBN
- Filter by category or availability
- Paginated table (25 per page) — handles 25,000+ books efficiently

### 🏷️ Category System
- 12 default categories (Science, Fiction, History, CS, Math, etc.)
- Each category has a short code (e.g. `SCI`, `FIC`, `CSC`)
- Add custom categories with custom codes
- Book IDs auto-increment per category: `CODE-0001`, `CODE-0002`...
- IDs are **permanent** and **never reused**

### 📤 Issue & Return System
- Issue books to members with configurable loan periods (7/14/21/30 days)
- Auto-validates availability before issuing
- Return books with automatic fine calculation ($1.00/day overdue)
- View all active issues, overdue books, and return history
- Members can view their own issue history

### 👥 User Management (Admin)
- Create, edit, delete user accounts
- Assign Admin or Member roles
- View all registered users

### 📊 Admin Dashboard
- Total titles, copies, available copies
- Active issues and overdue count
- Member count and fines collected
- Recent activity feed
- Books by category breakdown

---

## 🗄️ Database Schema

The SQLite database (`backend/library.db`) is auto-created on first run.

| Table         | Purpose                                    |
|---------------|--------------------------------------------|
| `users`       | User accounts with hashed passwords        |
| `categories`  | Book categories with unique codes          |
| `book_counter`| Per-category counter for ID generation     |
| `books`       | Book records with category-based unique ID |
| `issues`      | Issue/return transactions with fines       |

---

## 🔌 API Endpoints

### Auth (`/api/auth`)
| Method | Path             | Access | Description        |
|--------|-----------------|--------|--------------------|
| POST   | `/login`        | Public | Login              |
| POST   | `/register`     | Admin  | Create new user    |
| GET    | `/users`        | Admin  | List all users     |
| PUT    | `/users/:id`    | Admin  | Update user        |
| DELETE | `/users/:id`    | Admin  | Delete user        |
| GET    | `/me`           | Auth   | Get own profile    |

### Books (`/api/books`)
| Method | Path                    | Access | Description              |
|--------|------------------------|--------|--------------------------|
| GET    | `/`                    | Auth   | List books (paginated)   |
| GET    | `/:id`                 | Auth   | Get single book          |
| POST   | `/`                    | Admin  | Add book                 |
| PUT    | `/:id`                 | Admin  | Update book              |
| DELETE | `/:id`                 | Admin  | Delete book              |
| GET    | `/meta/categories`     | Auth   | List categories          |
| POST   | `/meta/categories`     | Admin  | Add category             |

### Issues (`/api/issues`)
| Method | Path                    | Access | Description              |
|--------|------------------------|--------|--------------------------|
| POST   | `/issue`               | Admin  | Issue book to member     |
| POST   | `/return/:issueId`     | Admin  | Return a book            |
| GET    | `/`                    | Auth   | List issues              |
| GET    | `/stats/dashboard`     | Admin  | Dashboard statistics     |

---

## ⚙️ Configuration

**Backend environment variables** (optional, set in terminal before running):
```bash
export PORT=5000              # API port (default: 5000)
export JWT_SECRET=your_secret # JWT signing key (change in production!)
```

---

## 🛡️ Security Notes

- Passwords are hashed with **bcryptjs** (10 rounds)
- All API routes require JWT authentication
- Admin-only routes are protected by role middleware
- Foreign key constraints enforced in SQLite
- Cannot delete books with active issues
- Cannot delete your own admin account

---

## 📈 Scaling to 25,000 Books

The system handles large catalogs efficiently:
- Indexed columns: `category_id`, `title`, `issue status`, `user_id`
- SQLite WAL mode for better concurrent reads
- Paginated API responses (never loads all 25k books at once)
- Search uses SQL `LIKE` with indexed fields

For even larger scale, the backend can be migrated to PostgreSQL or MySQL by swapping `better-sqlite3` for `pg` or `mysql2` with minimal code changes.
