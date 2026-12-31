import { getDb } from '@/db';
import { students } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { SignJWT, jwtVerify, errors } from 'jose';
import { cookies } from 'next/headers';
import { admitted } from './consent';
import { promisify } from 'node:util';
import crypto from 'node:crypto';

const COOKIE_NAME = 'acs_student_session';

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw Error('Set AUTH_SECRET (32+ characters)');
  return new TextEncoder().encode(secret);
}

const derive = promisify(crypto.scrypt);
export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = ((await derive(password, salt, 64)) as Buffer).toString('hex');
  return `${salt}:${derived}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedBuffer = (await derive(password, salt, 64)) as Buffer;
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export interface StudentSessionPayload {
  version?: number;
  studentId: number;
  email: string;
  fullName: string;
  age: number;
  ageConfirmed: boolean;
  level: string;
}

export async function signStudentToken(payload: StudentSessionPayload): Promise<string> {
  return new SignJWT({ studentId: payload.studentId, version: payload.version ?? 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(getSecretKey());
}

export async function verifyStudentToken(token: string): Promise<StudentSessionPayload | null> {
  const secret = getSecretKey();
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] }));
  } catch (error) {
    // Production minification changes error names. A rejected cookie is a signed-out session.
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
  if (typeof payload.studentId !== 'number') return null;
  return lookup(payload.studentId, payload.version);
}

export async function setStudentSessionCookie(payload: StudentSessionPayload): Promise<void> {
  const token = await signStudentToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearStudentSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getStudentSession(): Promise<StudentSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStudentToken(token);
}

async function lookup(id: number, version: unknown) {
  const [row] = await getDb()
    .select({
      studentId: students.id,
      blocked: students.blocked,
      consent: students.consent,
      email: students.email,
      fullName: students.fullName,
      age: students.age,
      ageConfirmed: students.ageConfirmed,
      level: students.level,
      version: students.version,
    })
    .from(students)
    .where(eq(students.id, id));
  if (!row || row.version !== version || !admitted(row)) return null;
  return {
    studentId: row.studentId,
    version: row.version,
    email: row.email,
    age: row.age,
    ageConfirmed: row.ageConfirmed,
    level: row.level,
    fullName: row.fullName,
  };
}
