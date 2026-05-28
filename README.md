# RESTful Auth API

A production-ready **Node.js / Express** authentication REST API with JWT-based access & refresh token rotation, email verification, and password reset — built with a clean modular architecture.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (ESM) |
| Framework | Express 5 |
| Database | MongoDB via Mongoose |
| Auth | JWT (Access + Refresh Tokens) |
| Validation | Joi (DTO pattern) |
| Password Hashing | bcryptjs |
| Email | Nodemailer (SMTP) |
| Containerization | Docker + Docker Compose |

---

## Project Structure

```
├── server.js
├── src/
│   ├── app.js
│   ├── common/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── email.js
│   │   ├── dto/
│   │   │   └── base.dto.js
│   │   ├── middleware/
│   │   │   └── validate.middleware.js
│   │   └── utils/
│   │       ├── api-error.js
│   │       ├── api-response.js
│   │       └── jwt.utils.js
│   └── module/
│       ├── auth/
│       │   ├── auth.controller.js
│       │   ├── auth.service.js
│       │   ├── auth.model.js
│       │   ├── auth.route.js
│       │   ├── auth.middleware.js
│       │   └── dto/
│       │       ├── register.dto.js
│       │       ├── login.dto.js
│       │       ├── forgot-password.dto.js
│       │       └── reset-password.dto.js
│       └── cart/
├── docker-compose.yml
├── env.example
└── package.json
```

---

## Architecture Highlights

- **DTO Pattern** — All request bodies are validated through Joi-based DTO classes before reaching controllers.
- **Centralised Error Handling** — `ApiError` class with static factory methods propagated via Express's async error pipeline.
- **Refresh Token Rotation** — Refresh tokens are stored as SHA-256 hashes. On each refresh, a new pair is issued and the old one is invalidated.
- **Secure Cookies** — Refresh tokens are delivered via `HttpOnly`, `Secure`, `SameSite=Strict` cookies; access tokens are returned in the response body.
- **Email Verification** — Users receive a verification token on registration; login is blocked until confirmed.
- **Password Reset** — Time-limited (15 min) reset tokens are hashed before storage and verified on redemption.

---

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose

### Installation

```bash
git clone <your-repo-url>
cd <project-folder>
npm install
cp env.example .env
# Fill in all values in .env
npm run docker:up
npm run dev
```

### Environment Variables

```env
PORT=8080
NODE_ENV=development

MONGODB_URI=mongodb://admin:password@localhost:27017/authdb?authSource=admin

JWT_ACCESS_SECRET=your_access_secret_here
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_REFRESH_EXPIRES_IN=7d

SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_user
SMTP_PASSWORD=your_mailtrap_password
SMTP_FROM_NAME=Auth API
SMTP_FROM_EMAIL=noreply@yourdomain.com

CLIENT_URL=http://localhost:8080
```

---

## API Reference

**Base URL:** `http://localhost:8080/api`

All responses follow a consistent envelope:

```json
{
  "statusCode": 200,
  "message": "Success",
  "data": {}
}
```

---

## Endpoint Summary

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Register new user |
| `GET` | `/api/auth/verify-email/:token` | No | Verify email address |
| `POST` | `/api/auth/login` | No | Login, receive tokens |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token |
| `POST` | `/api/auth/logout` | Bearer | Invalidate session |
| `GET` | `/api/auth/me` | Bearer | Get own profile |
| `POST` | `/api/auth/forgot-password` | No | Request password reset email |
| `PUT` | `/api/auth/reset-password/:token` | No | Set new password |

---

## Endpoints

### `POST /api/auth/register`

**Request Body**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password@123"
}
```

> Password must be 8+ characters with at least one uppercase, lowercase, number, and special character (`@$!%*?&`).

**Response `201`**
```json
{
  "statusCode": 201,
  "message": "Registration successful. Please verify your email.",
  "data": {
    "_id": "665f1a2b3c4d5e6f7a8b9c0d",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "isVerified": false,
    "createdAt": "2025-05-28T10:00:00.000Z",
    "updatedAt": "2025-05-28T10:00:00.000Z"
  }
}
```

| Status | Message |
|---|---|
| `400` | Validation error |
| `409` | Email already exists |
| `500` | Failed to send verification email |

---

### `GET /api/auth/verify-email/:token`

Token is received via the verification email sent on registration.

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Email verified successfully",
  "data": null
}
```

| Status | Message |
|---|---|
| `400` | Invalid or expired verification token |

---

### `POST /api/auth/login`

**Request Body**
```json
{
  "email": "jane@example.com",
  "password": "Password@123"
}
```

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "665f1a2b3c4d5e6f7a8b9c0d",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user",
      "isVerified": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Cookie Set**
```
Set-Cookie: refreshToken=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
```

| Status | Message |
|---|---|
| `400` | Validation error |
| `401` | Invalid email or password |
| `401` | Please verify your email before logging in |

---

### `POST /api/auth/refresh`

Requires the `refreshToken` cookie set by `/login`. Issues a new access token and rotates the refresh token.

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Token refreshed",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

| Status | Message |
|---|---|
| `401` | Invalid refresh token |

---

### `POST /api/auth/logout`

🔒 **Protected**

**Headers**
```
Authorization: Bearer <accessToken>
```

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Logout successful",
  "data": null
}
```

---

### `GET /api/auth/me`

🔒 **Protected**

**Headers**
```
Authorization: Bearer <accessToken>
```

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "User profile retrieved",
  "data": {
    "_id": "665f1a2b3c4d5e6f7a8b9c0d",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "isVerified": true,
    "createdAt": "2025-05-28T10:00:00.000Z",
    "updatedAt": "2025-05-28T10:00:00.000Z"
  }
}
```

| Status | Message |
|---|---|
| `401` | No token provided |
| `401` | Invalid access token |

---

### `POST /api/auth/forgot-password`

Sends a password reset token to the provided email.

**Request Body**
```json
{
  "email": "jane@example.com"
}
```

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Password reset email sent",
  "data": null
}
```

> Reset token expires in **15 minutes**.

---

### `PUT /api/auth/reset-password/:token`

Token is received in the password reset email.

**Request Body**
```json
{
  "password": "NewPassword@456"
}
```

**Response `200`**
```json
{
  "statusCode": 200,
  "message": "Password reset successful",
  "data": null
}
```

| Status | Message |
|---|---|
| `400` | Validation error |
| `400` | Invalid or expired reset token |

---

## Testing

### curl

**Register**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Password@123"}'
```

**Verify Email**
```bash
curl -X GET http://localhost:8080/api/auth/verify-email/<token>
```

**Login**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"jane@example.com","password":"Password@123"}'
```

**Refresh Token**
```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -b cookies.txt
```

**Get Profile**
```bash
curl -X GET http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

**Logout**
```bash
curl -X POST http://localhost:8080/api/auth/logout \
  -H "Authorization: Bearer <accessToken>" \
  -b cookies.txt
```

**Forgot Password**
```bash
curl -X POST http://localhost:8080/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com"}'
```

**Reset Password**
```bash
curl -X PUT http://localhost:8080/api/auth/reset-password/<token> \
  -H "Content-Type: application/json" \
  -d '{"password":"NewPassword@456"}'
```

---

### Postman

**Setup**

1. Create a new Collection called `Auth API`
2. Set a Collection Variable `baseUrl` = `http://localhost:8080/api`
3. Set a Collection Variable `accessToken` (leave blank — populated after login)

---

**Register**
- Method: `POST`
- URL: `{{baseUrl}}/auth/register`
- Body → raw → JSON:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password@123"
}
```

---

**Verify Email**
- Method: `GET`
- URL: `{{baseUrl}}/auth/verify-email/<token>`

---

**Login**
- Method: `POST`
- URL: `{{baseUrl}}/auth/login`
- Body → raw → JSON:
```json
{
  "email": "jane@example.com",
  "password": "Password@123"
}
```
- Tests tab — auto-save access token:
```javascript
const res = pm.response.json();
pm.collectionVariables.set("accessToken", res.data.accessToken);
```

> Postman automatically stores the `refreshToken` cookie for subsequent requests.

---

**Refresh Token**
- Method: `POST`
- URL: `{{baseUrl}}/auth/refresh`
- Body: none — Postman sends the cookie automatically

---

**Get Profile**
- Method: `GET`
- URL: `{{baseUrl}}/auth/me`
- Headers:
  - `Authorization` : `Bearer {{accessToken}}`

---

**Logout**
- Method: `POST`
- URL: `{{baseUrl}}/auth/logout`
- Headers:
  - `Authorization` : `Bearer {{accessToken}}`

---

**Forgot Password**
- Method: `POST`
- URL: `{{baseUrl}}/auth/forgot-password`
- Body → raw → JSON:
```json
{
  "email": "jane@example.com"
}
```

---

**Reset Password**
- Method: `PUT`
- URL: `{{baseUrl}}/auth/reset-password/<token>`
- Body → raw → JSON:
```json
{
  "password": "NewPassword@456"
}
```

---

## Docker

```bash
npm run docker:up      # Start MongoDB container
npm run docker:down    # Stop containers
npm run docker:logs    # Stream container logs
```

---

## Security Notes

- Access tokens expire in **15 minutes**
- Refresh tokens expire in **7 days** and rotate on every use
- Refresh tokens are stored as **SHA-256 hashes** — raw tokens never touch the database
- Passwords hashed with **bcrypt** at cost factor 12
- Reset and verification tokens are single-use and time-limited
- All sensitive fields (`password`, `refreshToken`, `verificationToken`, `resetPasswordToken`, `resetPasswordExpires`) use Mongoose `select: false`