import { app } from './app.ts'
import { config } from './config.ts'

app.listen(config.PORT, (err) => {
  if (err) throw err
  console.log(`API de CV-MASTER en http://localhost:${config.PORT}/api`)
})
