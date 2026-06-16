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

---

## 🎯 What You Can Do

### Create a Document
1. Click **"New Document"** button
2. Enter title and content
3. Click **"Create"**

### Edit a Document
1. Click the **edit icon** (pencil) on any document
2. Modify title or content
3. Click **"Update"**

### Delete a Document
1. Click the **delete icon** (trash) on any document
2. Confirm deletion

### Search Documents
1. Type in the search bar
2. Results update automatically
3. Click **"Clear search"** to reset

---

## 📊 Features Overview

| Feature | Description |
|---------|-------------|
| **Document List** | View all documents with pagination |
| **Create** | Add new documents with title & content |
| **Edit** | Update existing documents |
| **Delete** | Remove documents (with confirmation) |
| **Search** | Search in title and content |
| **Health Status** | Real-time backend health indicator |
| **Toast Notifications** | Success/error messages |

---

## 🎨 UI Tour

### Header
- **Logo** - EFO DocQuery branding
- **Health Status** - Green = healthy, Red = backend down

### Main Area
- **Search Bar** - Search documents
- **New Document Button** - Create new document
- **Document Cards** - List of documents with actions

### Document Card
- **Title** - Document title
- **Content Preview** - First few lines
- **Metadata** - Created date and time
- **Actions** - Edit and delete buttons

---

## 🔍 Troubleshooting

### Backend Not Connected

**Symptom:** Red health status, "Backend unavailable"

**Fix:**
```bash
# Start the backend
cd efo-docquery-backend
python run.py
```

### Port Already in Use

**Symptom:** "Port 3000 is already in use"

**Fix:**
```bash
# Use different port
PORT=3001 npm run dev
```

### API Key Error

**Symptom:** "Invalid API key" errors

**Fix:**
```env
# Check .env.local matches backend config
NEXT_PUBLIC_API_KEY=DEMO
```

---

## 🐳 Docker Quick Start

### Build and Run with Docker

```bash
# Build image
docker build -t efo-docquery-frontend .

# Run container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 \
  -e NEXT_PUBLIC_API_KEY=DEMO \
  efo-docquery-frontend
```

### Full Stack with Docker Compose

```bash
# Create .env file with Oracle credentials
cat > .env << EOF
ORACLE_USER=your_user
ORACLE_PASSWORD=your_password
ORACLE_DSN=your_host:1521/service
API_KEY_DEMO=DEMO
EOF

# Start everything
docker-compose up --build
```

**Frontend:** http://localhost:3000
**Backend API:** http://localhost:5000

---

## 📝 Development Tips

### Hot Reload
Changes to code automatically reload the page

### DevTools
Open browser console to see:
- API requests
- Rate limit info
- Error messages

### Component Editing
- Edit `src/components/*.tsx` for UI changes
- Edit `src/app/page.tsx` for main page logic
- Edit `src/lib/api.ts` for API methods

---

## 🎯 Common Tasks

### Change API URL
```env
# .env.local
NEXT_PUBLIC_API_URL=http://your-backend:5000/api/v1
```

### Change API Key
```env
# .env.local
NEXT_PUBLIC_API_KEY=your-key-here
```

### Build for Production
```bash
npm run build
npm start
```

---

## ✨ Next Steps

1. **Customize Styles** - Edit `tailwind.config.js`
2. **Add Features** - Check `README.md` for roadmap
3. **Deploy** - Use Vercel, Netlify, or Docker

---

**Happy coding! 🚀**

Visit the full [README.md](README.md) for detailed documentation.
