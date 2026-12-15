# Bengaluru Civic Connect

**Bengaluru Civic Connect** is a full-stack MERN (MongoDB, Express.js, React, Node.js) smart civic grievance reporting and SLA tracking platform designed for Bengaluru citizens, department officials, and city administrators.

---

## Key Features

### Core Capabilities
- **Role-Based Authentication & Security**: JWT authentication, `bcryptjs` password hashing, rate-limited auth routes, Helmet security headers, CORS protection, Express-Validator request validation, and role-based route guards (`citizen`, `official`, `admin`).
- **Geo-Tagged Complaint Submission**: Citizens report issues (`Pothole`, `Garbage`, `Water Leakage`, `Streetlight`, `Drainage`, `Other`) with photo upload (Cloudinary when configured, automatic local `/uploads` fallback) and interactive Leaflet map pin / GPS geolocation.
- **Filtering, Search & Pagination**: Filter complaints by category, status, Bengaluru area, date range, overdue flag, and keyword search.
- **Status Tracking & Timeline**: Every status transition (`Pending` → `In Progress` → `Resolved`) and SLA escalation is recorded in an auditable timeline with remarks and actor details.
- **Citizen Feedback**: One-time 1–5 star rating and comment allowed only after complaint resolution by the reporting citizen.

### Smart Civic Features
1. **Department Auto-Routing**:
   - `Pothole` → **Roads & Infrastructure**
   - `Garbage` → **Solid Waste Management**
   - `Water Leakage` → **Water Supply (BWSSB)**
   - `Streetlight` → **Electricity (BESCOM)**
   - `Drainage` → **Storm Water Drain**
   - `Other` → **General/Admin**
2. **Interactive Live City Map**: Leaflet + OpenStreetMap view with color-coded status pins (`Pending`, `In Progress`, `Resolved`, `Overdue`), popups linking to complaint details, and category/status/area filters.
3. **50m Geospatial Duplicate Detection**: Uses MongoDB `2dsphere` `$near` queries on submission to warn about unresolved same-category complaints within 50 meters—allowing citizens to **Support** (upvote) the existing complaint or choose **Submit Anyway**.
4. **SLA Countdown & Automated Escalation**: Category-based SLAs (Garbage 24h, Water Leakage & Drainage 48h, Pothole & Streetlight & Other 72h). A `node-cron` job runs every 15 minutes to flag overdue complaints and notify Admins.
5. **In-App & Optional Email Notifications**: Bell icon dropdown with unread count, mark-as-read, and alerts on submission, assignment, status updates, SLA escalation, and resolution. Optional Nodemailer email dispatch controlled by `ENABLE_EMAIL_NOTIFICATIONS`.
6. **Admin Analytics & Density Heatmap**: Recharts visualizations (by category, by status, 30-day trend), `leaflet.heat` complaint density heatmap with Pins/Heatmap toggle, assignment/reassignment controls, overdue tracker, and user management.

---

## Folder Structure

```text
cia-3 project/
├── backend/
│   ├── config/          # DB, Cloudinary, constants & SLA/department mappings
│   ├── controllers/     # Auth, Complaint, User, Admin, Notification controllers
│   ├── jobs/            # 15-minute SLA escalation node-cron job
│   ├── middleware/      # JWT auth, Multer upload, validation, rate limiter, errors
│   ├── models/          # Mongoose schemas (User, Complaint w/ 2dsphere, Notification)
│   ├── routes/          # Express route definitions
│   ├── seed/            # Database seed script (users + 25 Bengaluru complaints)
│   ├── tests/           # Integration test suite (node:test + supertest)
│   ├── uploads/         # Local fallback storage for uploaded complaint images
│   ├── utils/           # Department router, SLA calculator, email & notification helpers
│   ├── app.js           # Express app configuration
│   ├── server.js        # Server entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/         # Axios instance w/ JWT interceptor + typed endpoint wrappers
│   │   ├── components/  # Navbar, Maps, HeatmapLayer, Timeline, Badges, Modals
│   │   ├── context/     # AuthContext & NotificationContext
│   │   ├── pages/       # Landing, Auth, Citizen/Official/Admin Dashboards, Map, Details
│   │   ├── utils/       # Constants & date/SLA formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new citizen account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Private | Fetch authenticated user profile |
| `PUT` | `/api/auth/me` | Private | Update user name/phone |
| `GET` | `/api/complaints` | Private | List complaints (scoped by role, filtered & paginated) |
| `GET` | `/api/complaints/map` | Private | Fetch complaint coordinates & status for Map View |
| `POST` | `/api/complaints/check-duplicate` | Private | Check 50m radius for unresolved duplicate complaints |
| `POST` | `/api/complaints` | Private | Create complaint (multipart photo, auto-routing, duplicate check) |
| `GET` | `/api/complaints/:id` | Private | Get complaint details, timeline, and feedback |
| `PATCH` | `/api/complaints/:id/status` | Official / Admin | Update complaint status and add remark |
| `POST` | `/api/complaints/:id/support` | Private | Upvote/support an unresolved complaint |
| `POST` | `/api/complaints/:id/feedback` | Citizen (Creator) | Submit 1–5 star rating & comment after resolution |
| `GET` | `/api/admin/stats` | Admin | Dashboard stats, chart aggregations, and heatmap points |
| `GET` | `/api/admin/overdue` | Admin | List SLA-breached unresolved complaints |
| `PATCH` | `/api/admin/complaints/:id/assign` | Admin | Assign/reassign complaint to official or override department |
| `POST` | `/api/admin/sla-check` | Admin | Manually trigger SLA escalation job |
| `GET` | `/api/users` | Admin | List all users with role/search filters |
| `GET` | `/api/users/officials` | Official / Admin | List active department officials |
| `POST` | `/api/users` | Admin | Create a new user or department official |
| `PUT` | `/api/users/:id` | Admin | Update user role, department, or active status |
| `DELETE` | `/api/users/:id` | Admin | Delete a user account |
| `GET` | `/api/notifications` | Private | Get user notifications and unread count |
| `PATCH` | `/api/notifications/:id/read` | Private | Mark a single notification as read |
| `PATCH` | `/api/notifications/read-all` | Private | Mark all notifications as read |

---

## Setup & Run Instructions

### Render deployment

The root `render.yaml` defines one web service. Render builds the frontend and
serves it from the Express API, so browser requests use the same origin.

1. In Render, create a Blueprint from this repository's `main` branch.
2. Enter the current MongoDB Atlas connection string for `MONGO_URI` when
   prompted. Keep it in Render's environment settings, never in Git.
3. Allow the Render service's outbound IPs in MongoDB Atlas Network Access.
4. Open the service URL and check `/api/health`, registration, and login.

For durable uploaded photos, configure `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render. Without Cloudinary,
photos are written to the service's local filesystem and can disappear after a
restart or redeploy. The free Render service can also sleep when idle, which
pauses the in-process SLA check until it wakes up.


### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (local MongoDB Community Server running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` and set your `MONGO_URI` and a strong `JWT_SECRET`.

Seed demo users and 25 Bengaluru complaints:
```bash
npm run seed
```

Start the backend API server:
```bash
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Login Credentials (Created by `npm run seed`)

Password for all demo accounts: **`Password@123`**

| Role | Email | Department |
| :--- | :--- | :--- |
| **Admin** | `admin@bengalurucivic.in` | All Departments |
| **Official** | `roads@bengalurucivic.in` | Roads & Infrastructure |
| **Official** | `waste@bengalurucivic.in` | Solid Waste Management |
| **Official** | `water@bengalurucivic.in` | Water Supply (BWSSB) |
| **Official** | `power@bengalurucivic.in` | Electricity (BESCOM) |
| **Official** | `drain@bengalurucivic.in` | Storm Water Drain |
| **Official** | `general@bengalurucivic.in` | General/Admin |
| **Citizen** | `arjun@citizen.in` | — |
| **Citizen** | `meera@citizen.in` | — |

---

## Screenshots

- _[Landing Page & Auto-Routing Overview Screenshot Placeholder]_
- _[Citizen Complaint Submission with Map Picker & 50m Duplicate Warning Screenshot Placeholder]_
- _[Bengaluru Live Map View with Color-Coded Status Pins Screenshot Placeholder]_
- _[Admin Analytics Dashboard, Recharts & Leaflet Density Heatmap Screenshot Placeholder]_

