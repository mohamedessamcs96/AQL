// Vercel's entry point. Vercel finds this file, sees it uses Express, and
// runs the exported app as one serverless function. "npm run build" makes
// dist/ from src/ first. Locally, use "npm run dev" instead.
import 'express'
import { createApp } from './dist/app.js'

export default createApp()
