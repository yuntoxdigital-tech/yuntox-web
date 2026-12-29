import { readAccount } from '@/server/session';

/** Only whether somebody is signed in, for the header of the static public pages. */
export async function GET(): Promise<Response> {
  return Response.json(
    { isSignedIn: (await readAccount()) !== null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
