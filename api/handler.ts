import type { Request, Response } from 'express';
import app from '../server.ts';

export default function handler(req: Request, res: Response) {
  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const apiPath = requestUrl.searchParams.get('__api_path');

  if (!apiPath || apiPath.startsWith('/') || apiPath.split('/').some((part) => !part || part === '.' || part === '..')) {
    return res.status(400).json({ error: 'Invalid API route.' });
  }

  requestUrl.searchParams.delete('__api_path');
  const query = requestUrl.searchParams.toString();
  req.url = `/api/${apiPath}${query ? `?${query}` : ''}`;
  return app(req, res);
}
