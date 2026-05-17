import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';

dotenv.config();

const testEmail = `auth_test_${Date.now()}@example.com`;
const testPassword = 'secure123';
const testName = 'Auth Test User';

describe('Auth API', () => {
  before(async () => {
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = 'test_jwt_secret';
    }
    await mongoose.connect(process.env.MONGO_URI);
  });

  after(async () => {
    await User.deleteMany({ email: testEmail });
    await mongoose.disconnect();
  });

  it('signup creates user without returning token', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: testName, email: testEmail, password: testPassword });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, testEmail);
    assert.equal(res.body.token, undefined);
    assert.match(res.body.message, /log in/i);
  });

  it('signup rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: testName, email: testEmail, password: testPassword });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /already registered/i);
  });

  it('signup rejects short password', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'X', email: `short_${Date.now()}@test.com`, password: '123' });

    assert.equal(res.status, 400);
  });

  it('login fails with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: 'wrongpassword' });

    assert.equal(res.status, 401);
    assert.match(res.body.message, /invalid credentials/i);
  });

  it('login fails for unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: testPassword });

    assert.equal(res.status, 401);
  });

  it('login succeeds with valid credentials and returns token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: testPassword });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, testEmail);
  });

  it('protected route rejects missing token', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('protected route works with valid token', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: testPassword });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, testEmail);
  });
});
