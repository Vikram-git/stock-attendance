import app from './app.js'
import { hasServiceRole } from './config/supabase.js'

const PORT = process.env.PORT || 5001

app.listen(PORT, () => {
  console.log(`Bakery API running on http://localhost:${PORT}`)
  if (!hasServiceRole()) {
    console.warn('WARNING: SUPABASE_SERVICE_ROLE_KEY not set — employee creation & password reset disabled')
  }
})
