process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_fmch_automated_suite';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = require('../src/app');
const userModel = require('../src/models/users.model');
const motherModel = require('../src/models/mother.model');
const counsellingModel = require('../src/models/counselling.model');
const questionModel = require('../src/models/questions.model');

const AWW_ID = new mongoose.Types.ObjectId().toString();
const OTHER_AWW_ID = new mongoose.Types.ObjectId().toString();
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const MOTHER_ID = new mongoose.Types.ObjectId().toString();
const SESSION_ID = new mongoose.Types.ObjectId().toString();
const QUESTION_ID = new mongoose.Types.ObjectId().toString();

const awwToken = jwt.sign({ id: AWW_ID, role: 'aww' }, process.env.JWT_SECRET);
const adminToken = jwt.sign({ id: ADMIN_ID, role: 'admin' }, process.env.JWT_SECRET);

function mockQuery(result) {
  const q = {
    select() { return q; },
    populate() { return q; },
    sort() { return q; },
    skip() { return q; },
    limit() { return q; },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return q;
}

test.beforeEach(() => {
  userModel.findById = (id) => {
    if (String(id) === AWW_ID) {
      return mockQuery({
        _id: AWW_ID,
        username: 'aww_one',
        email: 'aww1@fmch.org',
        role: 'aww',
        isActive: true,
      });
    }
    if (String(id) === ADMIN_ID) {
      return mockQuery({
        _id: ADMIN_ID,
        username: 'admin_one',
        email: 'admin@fmch.org',
        role: 'admin',
        isActive: true,
      });
    }
    return mockQuery(null);
  };
});

test('GET /api/health returns 200 or 503 with status JSON', async () => {
  const res = await request(app).get('/api/health');
  assert.ok([200, 503].includes(res.status));
  assert.ok(res.body.status === 'ok' || res.body.status === 'degraded');
});

test('POST /api/auth/register rejects role=admin with 403', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'hacker',
      email: 'hacker@fmch.org',
      password: 'Password123',
      role: 'admin',
    });

  assert.equal(res.status, 403);
  assert.match(res.body.message, /restricted to AWW/i);
});

test('POST /api/auth/register always creates AWW role and omits password', async () => {
  let createdPayload = null;
  userModel.findOne = () => mockQuery(null);
  userModel.create = async (payload) => {
    createdPayload = payload;
    return {
      _id: AWW_ID,
      username: payload.username,
      email: payload.email,
      role: payload.role,
      isActive: true,
    };
  };

  const res = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'new_aww',
      email: 'new_aww@fmch.org',
      password: 'Password123',
    });

  assert.equal(res.status, 201);
  assert.equal(createdPayload.role, 'aww');
  assert.equal(res.body.user.role, 'aww');
  assert.equal(res.body.user.password, undefined);
  assert.equal(res.body.token, undefined);
});

test('POST /api/auth/login rejects invalid credentials and deactivated users', async () => {
  userModel.findOne = () => mockQuery(null);
  const res1 = await request(app)
    .post('/api/auth/login')
    .send({ email: 'missing@fmch.org', password: 'Password123' });
  assert.equal(res1.status, 400);

  const hash = await bcrypt.hash('Password123', 4);
  userModel.findOne = () =>
    mockQuery({
      _id: AWW_ID,
      username: 'inactive_aww',
      email: 'inactive@fmch.org',
      password: hash,
      role: 'aww',
      isActive: false,
    });
  const res2 = await request(app)
    .post('/api/auth/login')
    .send({ email: 'inactive@fmch.org', password: 'Password123' });
  assert.equal(res2.status, 403);
});

test('GET /api/auth/me returns sanitized user for authenticated cookie', async () => {
  const res = await request(app)
    .get('/api/auth/me')
    .set('Cookie', [`token=${awwToken}`]);

  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'aww');
  assert.equal(res.body.user.password, undefined);
});

test('AWW cannot access Admin endpoints (returns 403)', async () => {
  const res1 = await request(app)
    .get('/api/admin/dashboard')
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(res1.status, 403);

  const res2 = await request(app)
    .get('/api/admin/mothers')
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(res2.status, 403);
});

test('AWW cannot access or update another AWW mother (returns 403)', async () => {
  motherModel.findById = () =>
    mockQuery({
      _id: MOTHER_ID,
      name: 'Other Mother',
      assignedAWW: { _id: OTHER_AWW_ID, toString: () => OTHER_AWW_ID },
    });

  const resGet = await request(app)
    .get(`/api/mothers/${MOTHER_ID}`)
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(resGet.status, 403);

  motherModel.findById = () =>
    mockQuery({
      _id: MOTHER_ID,
      name: 'Other Mother',
      assignedAWW: OTHER_AWW_ID,
    });

  const resPatch = await request(app)
    .patch(`/api/mothers/${MOTHER_ID}`)
    .set('Cookie', [`token=${awwToken}`])
    .send({ village: 'New Village' });
  assert.equal(resPatch.status, 403);
});

test('POST /api/mothers creates mother assigned to authenticated AWW', async () => {
  let savedMother = null;
  motherModel.create = async (payload) => {
    savedMother = payload;
    return { _id: MOTHER_ID, ...payload };
  };

  const res = await request(app)
    .post('/api/mothers')
    .set('Cookie', [`token=${awwToken}`])
    .send({
      name: 'Sita Devi',
      age: 26,
      village: 'Rampur',
      assignedAWW: OTHER_AWW_ID,
    });

  assert.equal(res.status, 201);
  assert.equal(savedMother.assignedAWW, AWW_ID);
});

test('GET /api/mothers returns paginated assigned mothers and validates filters', async () => {
  const badRes = await request(app)
    .get('/api/mothers?risklevel=extreme')
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(badRes.status, 400);

  motherModel.find = () =>
    mockQuery([{ _id: MOTHER_ID, name: 'Sita Devi', village: 'Rampur', risklevel: 'low' }]);
  motherModel.countDocuments = () => mockQuery(1);

  const okRes = await request(app)
    .get('/api/mothers?page=1&limit=10')
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.body.total, 1);
  assert.equal(okRes.body.data.length, 1);
});

test('GET /api/mothers/follow-ups classifies overdue, due_today, and upcoming', async () => {
  const past = new Date(Date.now() - 3 * 86400000);
  const future = new Date(Date.now() + 5 * 86400000);

  motherModel.find = () =>
    mockQuery([
      {
        _id: MOTHER_ID,
        name: 'Overdue Mother',
        age: 25,
        village: 'Rampur',
        trimester: 'second',
        risklevel: 'high',
        followUpRequired: true,
        nextCounsellingDate: past,
      },
      {
        _id: new mongoose.Types.ObjectId().toString(),
        name: 'Upcoming Mother',
        age: 23,
        village: 'Sitapur',
        trimester: 'first',
        risklevel: 'low',
        followUpRequired: false,
        nextCounsellingDate: future,
      },
    ]);
  counsellingModel.find = () => mockQuery([]);

  const res = await request(app)
    .get('/api/mothers/follow-ups')
    .set('Cookie', [`token=${awwToken}`]);

  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 2);
  assert.equal(res.body.data[0].followUpStatus, 'overdue');
  assert.equal(res.body.data[0].urgency, 'urgent');
  assert.equal(res.body.data[1].followUpStatus, 'upcoming');
  assert.equal(res.body.data[1].urgency, 'routine');
});

test('GET /api/mothers/:id/sessions returns counselling history for assigned mother', async () => {
  motherModel.findById = () => mockQuery({ _id: MOTHER_ID, assignedAWW: AWW_ID });
  counsellingModel.find = () =>
    mockQuery([{ _id: SESSION_ID, motherId: MOTHER_ID, status: 'completed' }]);
  counsellingModel.countDocuments = () => mockQuery(1);

  const res = await request(app)
    .get(`/api/mothers/${MOTHER_ID}/sessions`)
    .set('Cookie', [`token=${awwToken}`]);

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 1);
});

test('Duplicate active session is blocked (400) and active session can be resumed', async () => {
  motherModel.findById = () => mockQuery({ _id: MOTHER_ID, assignedAWW: AWW_ID });
  counsellingModel.findOne = () =>
    mockQuery({ _id: SESSION_ID, motherId: MOTHER_ID, awwId: AWW_ID, status: 'in_progress' });

  const createRes = await request(app)
    .post('/api/mothers/sessions')
    .set('Cookie', [`token=${awwToken}`])
    .send({ motherId: MOTHER_ID });
  assert.equal(createRes.status, 400);

  const resumeRes = await request(app)
    .get(`/api/mothers/${MOTHER_ID}/active-session`)
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(resumeRes.status, 200);
  assert.equal(resumeRes.body.session._id, SESSION_ID);
});

test('Invalid ObjectIds return HTTP 400', async () => {
  const res1 = await request(app)
    .get('/api/mothers/not-an-id')
    .set('Cookie', [`token=${awwToken}`]);
  assert.equal(res1.status, 400);

  const res2 = await request(app)
    .get('/api/admin/awws/not-an-id')
    .set('Cookie', [`token=${adminToken}`]);
  assert.equal(res2.status, 400);
});

test('Admin can list all mothers, dashboard stats, and update AWW without role change', async () => {
  motherModel.find = () => mockQuery([{ _id: MOTHER_ID, name: 'Sita', risklevel: 'medium' }]);
  motherModel.countDocuments = () => mockQuery(5);
  counsellingModel.countDocuments = () => mockQuery(2);
  userModel.countDocuments = () => mockQuery(3);

  const mothersRes = await request(app)
    .get('/api/admin/mothers')
    .set('Cookie', [`token=${adminToken}`]);
  assert.equal(mothersRes.status, 200);
  assert.equal(mothersRes.body.total, 5);

  const dashRes = await request(app)
    .get('/api/admin/dashboard')
    .set('Cookie', [`token=${adminToken}`]);
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.body.data.totalMothers, 5);
  assert.equal(dashRes.body.data.totalAwws, 3);

  const roleEscRes = await request(app)
    .patch(`/api/admin/awws/${AWW_ID}`)
    .set('Cookie', [`token=${adminToken}`])
    .send({ role: 'admin' });
  assert.equal(roleEscRes.status, 403);
});

test('Question validation in completeSession rejects unknown question IDs', async () => {
  counsellingModel.findById = () =>
    mockQuery({ _id: SESSION_ID, motherId: MOTHER_ID, awwId: AWW_ID, status: 'in_progress' });
  motherModel.findById = () => mockQuery({ _id: MOTHER_ID, age: 25, trimester: 'second' });
  questionModel.find = () => mockQuery([]);

  const res = await request(app)
    .patch(`/api/mothers/sessions/${SESSION_ID}/complete`)
    .set('Cookie', [`token=${awwToken}`])
    .send({
      responses: [{ questionId: QUESTION_ID, answer: 'Yes' }],
    });

  assert.equal(res.status, 404);
});
