import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const notFound = (what = 'Not found') => new HttpError(404, what)
export const forbidden = (why = 'You can’t do that') => new HttpError(403, why)
export const conflict = (why: string) => new HttpError(409, why)

export const unknownRoute: RequestHandler = (req, _res, next) => next(notFound(`No route for ${req.method} ${req.path}`))

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Some fields need fixing',
      fields: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    })
    return
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message })
    return
  }
  // multer and body-parser errors carry their own status
  const status = typeof error?.status === 'number' ? error.status : error?.code === 'LIMIT_FILE_SIZE' ? 413 : 500
  if (status >= 500) console.error(error)
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : String(error.message) })
}
