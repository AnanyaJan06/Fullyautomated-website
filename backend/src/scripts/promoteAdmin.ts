import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/User.model';

function readEmailArgument(): string {
  const index = process.argv.indexOf('--email');
  const email = index >= 0 ? process.argv[index + 1] : undefined;
  if (!email || email.startsWith('--')) {
    throw new Error('Usage: npm run promote:admin -- --email admin@example.com');
  }
  return email.trim().toLowerCase();
}

async function promoteExistingUser(): Promise<void> {
  const email = readEmailArgument();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please provide a valid email address.');
  }

  await connectDB();
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: 'admin' } },
    { new: true, runValidators: true }
  ).select('_id fullName email role');

  if (!user) {
    throw new Error(`No account exists for ${email}. Create the account first, then run this command again.`);
  }
  console.info(`Promoted ${user.email} (${user.fullName}) to admin.`);
}

promoteExistingUser()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Could not promote the account.');
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
