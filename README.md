# Gaya Loop — GreenEco Smart Recycling Platform

Full-stack MERN smart recycling & logistics platform (`client/` + `server/`).

## Features
- **Public Landing & Auth:** Landing page (`HomePage`), Customer registration/login with 6-digit Email OTP & password reset via EmailJS (`AuthPages`), dedicated `404` page, and Global Dark Mode toggle.
- **Customer Portal:** Overview dashboard, Schedule Pickup, Smart Bin Requests, Pickup History with status filtering & cancel action, Saved Addresses, Rewards & Impact catalog with voucher redemption (`ECO-XXXXXX`) & points history, Notifications Bell, and Profile settings.
- **Admin Console:** Isolated admin session & secret login endpoint (`/eco-ctrl-74x`), KPI analytics dashboard (`7d` / `30d` / `12m`), Pickup assignment/completion/ECO points awarding & CSV export, Bin Requests approval/notes, CRUD management for Users, Drivers, Factories, and Smart Bins, and real-time cross-tab sync.

## Setup

### 1. Server
```bash
cd server
npm install
cp .env.example .env
# Fill MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD in server/.env
npm run seed
npm run dev
```

### 2. Client
```bash
cd client
npm install
cp .env.example .env
# Optionally fill VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY
npm run dev
```
