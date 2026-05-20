# PolypAI — Polyp Segmentation & Classification System

A full-stack AI-powered medical application for colonoscopy polyp detection and classification.

## Tech Stack
- **Frontend**: React.js
- **Backend**: Node.js + Express
- **ML API**: FastAPI + Python
- **Database**: PostgreSQL
- **Models**: U-Net (segmentation) + EfficientNet (classification)

## Features
- Doctor login/signup with JWT authentication
- Upload colonoscopy image and run AI analysis
- U-Net model predicts polyp mask with red overlay
- EfficientNet classifies polyp type (Adenomatous, Normal, Hyperplastic, Serrated)
- Risk level detection based on coverage
- Patient details saved to PostgreSQL
- PDF report generation
- Admin dashboard with system stats
- Test history with search

## Project Structure
```
polyp-segmentation/
├── frontend/       # React app (port 3000)
├── backend/        # Node.js API (port 5000)
└── ml-api/         # FastAPI + AI models (port 8000)
```

## Setup Instructions

### 1. PostgreSQL
Create database and run the SQL schema in `backend/schema.sql`

### 2. Backend
```bash
cd backend
npm install
# Create .env file with your DB credentials
npm run dev
```

### 3. ML API
```bash
cd ml-api
# Place model.weights.h5 and polyp_efficientnet_model.h5 here
uvicorn main:app --reload --port 8000
```

### 4. Frontend
```bash
cd frontend
npm install
npm start
```

## Environment Variables
Create `backend/.env`:
```
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=polyp_db
DB_PASSWORD=yourpassword
DB_PORT=5432
JWT_SECRET=your_secret_key
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

## Note
Model files (`.h5`) are not included in this repo due to size.
Place them in the `ml-api/` folder before running.