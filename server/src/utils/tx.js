import mongoose from 'mongoose';

/**
 * Runs `fn(session)` inside a MongoDB transaction when USE_TRANSACTIONS=true
 * (requires a replica set). Otherwise runs `fn(null)` - queries then execute
 * without a session (fine for local standalone MongoDB; not atomic).
 * Always pass the session to every query: `.session(session)` / `{ session }`.
 */
export async function withTx(fn) {
  if (process.env.USE_TRANSACTIONS !== 'true') return fn(null);
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    session.endSession();
  }
}
