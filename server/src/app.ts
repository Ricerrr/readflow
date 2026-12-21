import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import authRoutes from './routes/auth'
import bookRoutes from './routes/books'
import sessionRoutes from './routes/sessions'
import statsRoutes from './routes/stats'
import libraryRoutes from './routes/library'

const app = express()
app.use(
  cors({
    origin: true,
    credentials: true,
  })
)
app.use(express.json())
app.use(morgan('dev'))

app.use('/api/auth', authRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/books', sessionRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api/library', libraryRoutes)

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'readflow-api' }))

export default app
