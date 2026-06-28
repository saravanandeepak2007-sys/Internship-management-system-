// server/index.js  ← REPLACE your existing file

require('dotenv').config()
const express    = require('express')
const cors       = require('cors')
const path       = require('path')
const mongoose   = require('mongoose')

const authRoutes   = require('./routes/auth')
const internRoutes = require('./routes/intern')
const adminRoutes  = require('./routes/admin')
const timelineRoutes = require('./routes/timeline');


const app  = express()
const PORT = process.env.PORT || 5000


// ─── Middleware ───────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ─── Routes ──────────────────────────────────────────────────────
app.use('/api/auth',   authRoutes)
app.use('/api/intern', internRoutes)
app.use('/api/admin',  adminRoutes)
app.use('/api/timeline', timelineRoutes)

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }))

// ─── MongoDB + Start ─────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB')
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message)
    process.exit(1)
  })