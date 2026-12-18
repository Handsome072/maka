import { iso8601 } from '@/server/format';
import { abort, json, route } from '@/server/http';
import { db, must } from '@/server/supabase';

export const dynamic = 'force-dynamic';

const TABLES = ['listings', 'listing_photos', 'users', 'reservations', 'conversations'] as const;

/**
 * Appelée plusieurs fois par jour par Vercel Cron (vercel.json). Le plan gratuit Supabase met le projet
 * en pause s'il ne reçoit pas « quelques requêtes par jour » sur la base pendant une semaine : un seul
 * appel quotidien ne suffisait pas (avis de pause reçu en décembre 2026).
 * Le plan gratuit de Vercel limite chaque cron à un passage par jour, d'où les six lignes de vercel.json.
 * Si CRON_SECRET est défini sur Vercel, Vercel l'envoie en « Bearer » et seuls ses appels passent.
 */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    abort(401, 'Unauthenticated.');
  }

  // De vraies lectures plutôt que des « head » : une erreur de la base remonte alors en 500 dans les logs Vercel.
  for (const table of TABLES) {
    must(await db().from(table).select('id').limit(1));
  }

  return json({ status: 'ok', queries: TABLES.length, timestamp: iso8601(new Date()) });
});
