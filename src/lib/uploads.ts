import path from 'path';
/** Where photos and private business documents are stored. UPLOAD_DIR points it at a persistent disk in production. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
