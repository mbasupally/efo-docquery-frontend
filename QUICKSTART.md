# Quick Start Guide - EFO DocQuery Frontend

## 🚀 Get Running in 3 Minutes

### Step 1: Prerequisites

Make sure the **backend is running**:
```bash
# In the backend directory
cd efo-docquery-backend
python run.py
# Should be running on http://localhost:5000
```

### Step 2: Install Dependencies

```bash
cd efo-docquery-frontend
npm install
```

### Step 3: Configure Environment

```bash
cp .env.example .env.local
```

The defaults work if backend is on `localhost:5000`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_API_KEY=DEMO
```

### Step 4: Start Development Server

```bash
npm run dev
```

✅ **Done!** Visit **http://localhost:3000**

