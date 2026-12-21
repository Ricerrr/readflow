import app from './app'
import { initSchema, seedData, ensureContents } from './db/schema'

initSchema()
seedData()
ensureContents()

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`[readflow] API running at http://localhost:${PORT}`))
