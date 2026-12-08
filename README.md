# BarangayConnect — City of Cabuyao

**BarangayConnect: A Web-Based Community Concern Reporting and Monitoring System with Map Location Tagging for the City of Cabuyao**
*University of Cabuyao (Pamantasan ng Cabuyao) • College of Computing Studies • CSP109 / CSP113 Group SEB-7*

## Project Structure

Frontend and backend are separated into independent, organized folders:

- `frontend/` — **React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Inter font**
  - `src/components/ui/` — shadcn/ui primitives
  - `src/components/layout/` — Sticky civic header, demo session switcher, footer
  - `src/components/auth/` — Register & login dialog + role/session access gates
  - `src/components/map/` — Interactive Cabuyao GIS map (`picker`, `view`, `monitor`, `analytics` modes)
  - `src/components/resident/` — Resident workflows (`SubmitConcernView`, `TrackConcernView`)
  - `src/components/admin/` — Barangay Admin/Staff workflows (`AdminDashboardView`, `ResidentVerificationView`, `AdminAnalyticsView`)
  - `src/components/shared/` — Accessible status/authenticity/verification badges & progression stepper
  - `src/data/` — City of Cabuyao barangays, categories, workflow validation rules, demo seed records
  - `src/services/` — Standalone client-side persistence (`localStoreService.ts`, no live backend calls yet)

- `backend/` — **Laravel (PHP 8.3)** *(Prepared, not wired to the UI yet)*
  - `database/migrations/` — Schema for Cabuyao user profiles/verification, `concerns`, and `concern_histories`
  - `app/Models/` — `User`, `Concern`, `ConcernHistory`
  - `app/Services/` — `ReferenceNumberService`, `ConcernWorkflowService`, `ReportGeneratorService`
  - `app/Http/Middleware/` — `EnsureAdminOrStaff`
  - `app/Http/Controllers/Api/` — `AuthController`, `ConcernController`, `AdminConcernController`, `ResidentVerificationController`, `ReportController`
  - `routes/api.php` — Versioned `/api/v1/*` routes aligned with Use Case and Sequence Diagrams

### Note on Laravel vs. Python
**Laravel alone** satisfies all current Use Case (`Register/Login`, `Submit Concern`, `Track Concern`, `Verify Residents`, `Check Authenticity`, `Update Status`, `Monitor Concerns & Map`, `Data Analysis`, `Authenticity Report`) and Sequence Diagram (`Web Server`, `Report Generator`, `Database`) requirements without needing a separate Python service. A Python microservice would only be needed in future iterations if ML-based image/text duplicate detection or spatial clustering were added.

## Running the Frontend UI

```bash
cd frontend
npm install
npm run dev
```
